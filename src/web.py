"""Loopback-only Web adapter. Demo mode never calls these endpoints."""
import hashlib
import json
import logging
import math
import mimetypes
import os
import threading
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import requests

from . import quotes
from .holidays import is_trading_day
from .scanner import PulseRadarScanner

ROOT = Path(__file__).resolve().parents[1] / "web"
ASSETS = {"/index.html", "/app.js", "/live.js", "/market.js", "/styles.css", "/radar.svg"}
RULES = ("target_price", "stop_loss", "volume_ratio", "five_min_gain")
INTERVAL = 60


def market_phase(now):
    clock = now.strftime("%H:%M")
    if not is_trading_day(now.date()):
        return "休市"
    if clock < "09:30":
        return "未开盘"
    if "11:30" < clock < "13:00":
        return "午间休市"
    return "已收盘" if clock > "15:00" else "交易中"


def validate_rules(raw):
    if not isinstance(raw, dict) or set(raw) != set(RULES):
        raise ValueError("请核对提醒条件")
    for value in raw.values():
        if value is not None and (type(value) not in (float, int) or not 0 < value <= 1e6
                                  or not math.isfinite(value) or round(value, 2) != value):
            raise ValueError("提醒值必须是正数，最多两位小数")
    if raw["stop_loss"] and raw["target_price"] and raw["stop_loss"] >= raw["target_price"]:
        raise ValueError("下方提醒价应小于目标价")
    return raw


class Radar:
    def __init__(self, config, path):
        self.scanner = PulseRadarScanner(config, str(path))
        self.manager = self.scanner.watchlist_mgr
        self.log = self.scanner.signal_logger
        self.lock = threading.RLock()
        self.cache = {}
        self.last_fetch = 0
        self.last_phase = None
        self.quotes = {}
        self.last_sample = {}
        self.day = None

    def cli_active(self):
        try:
            pid = int(self.scanner.pid_file.read_text().strip())
            if pid <= 0:
                return False
            os.kill(pid, 0)
            return True
        except (OSError, ValueError):
            return False

    def change(self, body):
        code = body.get("code", "")
        if not isinstance(code, str) or not quotes.CODE.fullmatch(code):
            raise ValueError("请输入沪深 A 股代码")
        action = body.get("action")
        with self.lock:
            self.manager.reload()
            existing = self.manager.get_stock_config(code)
            if action == "remove":
                self.manager.remove_stock(code)
            elif action in ("add", "edit"):
                rules = validate_rules(body.get("rules"))
                if action == "add":
                    if existing:
                        raise ValueError("已关注该股票，请刷新列表")
                    rows = quotes.quotes([code])
                    if not rows:
                        raise ValueError("暂时无法确认该股票的报价")
                    name = rows[0]["名称"]
                else:
                    if not existing:
                        raise ValueError("该股票已移出关注")
                    name = existing["name"]
                self.manager.set_rules(code, name, rules)
            else:
                raise ValueError("不支持此操作")
            self.last_fetch = 0
            self.last_sample.pop(code, None)
            self.cache.pop((code, "minute"), None)
            return {"ok": True}

    def series(self, code, period):
        key = (code, period)
        if period not in ("minute", "daily"):
            raise ValueError("不支持该时间范围")
        with self.lock:
            if not self.manager.get_stock_config(code):
                raise ValueError("请先关注这只股票")
            cached = self.cache.get(key)
            if cached and time.monotonic() - cached[0] < INTERVAL-2:
                return cached[1]
        data = quotes.minute_series(code) if period == "minute" else quotes.daily_series(code)
        if not data["points"]:
            raise ValueError("暂无可用走势")
        with self.lock:
            self.cache[key] = (time.monotonic(), data)
        return data

    def scan(self, rows, now):
        if self.day != now.date():
            self.scanner.watchlist_guard.reset_daily_state()
            self.scanner.signal_detector.vwap_detector._prev_vwap_position.clear()
            self.scanner._price_snapshots.clear()
            self.last_sample.clear()
            self.day = now.date()
        samples = [r for r in rows if quotes.fresh(r, now)
                   and r["行情时间"] > self.last_sample.get(r["代码"], "")]
        if not samples:
            return
        frame = self.scanner.enrich_quotes(samples)
        events = self.scanner.watchlist_guard.scan_watchlist(frame)
        # Prevent duplicate reminders on repeated page loads and server restarts.
        seen = self.log.get_today_signals() if events else []
        for e in events:
            duplicate = any(
                (p.get("stock_code"), p.get("signal_type")) == (e["stock_code"], e["signal_type"])
                and (p.get("quote_time") == e["quote_time"]
                     or (e.get("condition") and p.get("condition") == e["condition"]))
                for p in seen
            )
            if not duplicate:
                self.log.log_signal(e)
        self.last_sample.update({r["代码"]: r["行情时间"] for r in samples})

    def history(self):
        events = []
        files = sorted(self.log.output_dir.glob("pulse-radar-????-??-??.json"), reverse=True)
        for file in files[:30]:
            for item in reversed(self.log.get_signals_by_date(file.stem[-10:])):
                if not quotes.CODE.fullmatch(str(item.get("stock_code", ""))):
                    continue
                identity = [item.get(k) for k in ("stock_code","timestamp","signal_type","condition")]
                item["id"] = hashlib.sha256(json.dumps(identity).encode()).hexdigest()[:20]
                events.append(item)
        return events

    def snapshot(self, refresh=False):
        with self.lock:
            self.manager.reload()
            now = datetime.now(quotes.SHANGHAI)
            phase = market_phase(now)
            active = phase == "交易中"
            codes = tuple(s["code"] for s in self.manager.stocks if quotes.CODE.fullmatch(s["code"]))
            cli = self.cli_active()
            key = (now.date(), phase, codes, cli)
            error = None
            age = time.monotonic() - self.last_fetch
            interval = 10 if refresh else (INTERVAL-2 if active else 300)
            if self.last_phase != key or not self.last_fetch or age >= interval:
                try:
                    rows = quotes.quotes(codes)
                    if codes and not rows:
                        raise requests.RequestException("行情服务未返回有效报价")
                except (requests.RequestException, ValueError):
                    # Keep local history and the previous timestamped snapshot accessible.
                    error = "腾讯财经暂时不可用，已暂停新提醒。请稍后刷新行情。"
                else:
                    self.quotes = {r["代码"]: r for r in rows}
                    if active and self.manager.enabled and not cli:
                        self.scan(rows, now)
                    self.last_fetch = time.monotonic()
                    self.last_phase = key

            stocks = []
            for code in codes:
                cfg = self.manager.get_stock_config(code)
                r = self.quotes.get(code)
                stock = {"code": code, "name": cfg["name"], "rules": {k: cfg.get(k) for k in RULES}}
                if r:
                    stock.update(name=r["名称"], stamp=r["行情时间"], last=r["最新价"],
                                 close=r["昨收"], high=r["最高"], low=r["最低"], open=r["今开"],
                                 amount=r["成交额"]/1e8, turnover=r["换手率"], ratio=r["量比"],
                                 stale=active and not quotes.fresh(r, now))
                stocks.append(stock)
            return {"stocks": stocks, "alerts": self.history(), "phase": phase, "error": error,
                    "today": now.date().isoformat(), "enabled": self.manager.enabled,
                    "cli": cli, "interval": INTERVAL, "cliInterval": self.scanner.poll_interval}


class Handler(BaseHTTPRequestHandler):
    def reply(self, data, status=200, mime="application/json"):
        payload = data if isinstance(data, bytes) else json.dumps(data, allow_nan=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        url = urlsplit(self.path)
        host = self.headers.get("Host")
        origin = self.headers.get("Origin")
        port = self.server.server_port
        if host not in (f"127.0.0.1:{port}", f"localhost:{port}") or origin not in (None, f"http://{host}"):
            return self.reply({"error": "仅限本机访问"}, 403)
        radar = self.server.radar
        try:
            if self.command == "POST":
                if (url.path != "/api/watchlist" or self.headers.get_content_type() != "application/json"
                        or self.headers.get("X-PulseRadar") != "web"):
                    return self.reply({"error": "请求不受支持"}, 403)
                size = int(self.headers.get("Content-Length", "0"))
                if not 0 < size <= 2048:
                    raise ValueError("表单长度无效")
                body = json.loads(self.rfile.read(size))
                if not isinstance(body, dict):
                    raise ValueError("表单格式无效")
                return self.reply(radar.change(body))
            params = dict((k, v[0]) for k, v in parse_qs(url.query).items())
            if url.path == "/api/snapshot":
                return self.reply(radar.snapshot(params.get("refresh") == "1"))
            if url.path == "/api/series":
                return self.reply(radar.series(params.get("code"), params.get("period")))
            if url.path == "/api/search":
                return self.reply(quotes.search(params.get("q", "").strip()))
            path = "/index.html" if url.path == "/" else url.path
            if path in ASSETS:
                return self.reply((ROOT / path[1:]).read_bytes(), mime=mimetypes.guess_type(path)[0])
            self.reply({"error": "未找到资源"}, 404)
        except (requests.RequestException, IndexError, KeyError, json.JSONDecodeError):
            self.reply({"error": "暂时无法获取数据，请稍后重试"}, 502)
        except ValueError as exc:
            self.reply({"error": str(exc)}, 400)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception:
            logging.exception("Web request failed")
            self.reply({"error": "本地服务异常，请检查配置和日志"}, 500)

    do_POST = do_GET


def serve(config, config_path, port):
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as server:
        server.radar = Radar(config, config_path)
        print(f"PulseRadar Web  http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
