"""Offline contract tests across the Tencent adapter, scanner, Skill and Web."""
import json
from datetime import datetime, timedelta
from unittest.mock import patch

import pytest
import requests

from src import quotes
from src.main import load_config
from src.scanner import PulseRadarScanner
from src.web import Radar, market_phase, validate_rules

NOW = datetime(2026, 12, 16, 10, 30, tzinfo=quotes.SHANGHAI)
RULES = dict(target_price=101, stop_loss=95, volume_ratio=None, five_min_gain=None)


def quote(code="603986", price=102, at=NOW):
    return {"代码": code, "名称": "测试", "最新价": price, "昨收": 100, "换手率": 1.0,
            "涨跌幅": price-100, "最高": 103, "最低": 98, "今开": 99, "成交量": 12000,
            "成交额": 120000000, "量比": 1, "行情时间": at.replace(tzinfo=None).isoformat()}


@pytest.fixture
def config_path(tmp_path):
    path = tmp_path / "config.json"
    path.write_text(json.dumps({
        "output_dir": str(tmp_path / "logs"), "notifications": {"desktop": False},
        "watchlist": {"enabled": True, "push_threshold": 30, "stocks": [
            {"code": "603986", "name": "测试", **RULES, "custom": "keep"}
        ]},
    }))
    return path


@pytest.fixture
def web(config_path, monkeypatch):
    with patch("src.web.datetime") as clock:
        clock.now.return_value = NOW
        monkeypatch.setattr(quotes, "quotes", lambda codes: [quote(c) for c in codes])
        yield Radar(load_config(config_path), config_path)


def test_provider_parses_units_and_rejects_mismatches():
    fields = [""] * 50
    for k, value in {1:"测试", 2:"603986", 3:"12.50", 4:"12.10", 30:"20261216102530",
                     36:"234", 37:"29.25", 44:"20", 49:"3.5"}.items():
        fields[k] = value
    raw = 'v_sh603986="' + "~".join(fields) + '";'
    row, = quotes.parse_quotes(raw, ["sh603986"])
    assert (row["行情时间"],row["成交额"],row["流通市值"],row["量比"]) == (
        "2026-12-16T10:25:30", 292500, 2e9, 3.5)
    assert not quotes.parse_quotes(raw, ["sz000001"])
    for value in ["NaN", "0", "inf", "not a price"]:
        assert not quotes.parse_quotes(raw.replace("12.50",value), ["sh603986"])


def test_real_minute_series_uses_increments_and_no_postclose_bars():
    with patch("src.quotes._request") as request:
        request.return_value.json.return_value = {"data":{"sh603986":{"data":{
            "date":"20261216", "data":["0930 10 50", "0931 11 110", "1500 12 150", "1530 13 200"]
        }}}}
        result = quotes.minute_series("603986")
        assert result["points"] == [["09:30",10,50],["09:31",11,60],["15:00",12,40]]


def test_cli_uses_live_watchlist_and_web_reads_log(config_path, web):
    scanner = PulseRadarScanner(load_config(config_path), str(config_path))
    web.change({"action":"edit","code":"603986","rules":dict(RULES,target_price=107)})
    web.change({"action":"add","code":"000001","rules":RULES})
    assert web.manager.get_stock_config("603986")["custom"] == "keep"
    with (patch("src.scanner.datetime", wraps=datetime) as clock,
          patch("src.scanner.push_watchlist_report"),
          patch("src.scanner.notify_signal", return_value=True)):
        clock.now.return_value = NOW
        events = scanner.scan_once()
        assert [e["stock_code"] for e in events] == ["000001"]
        assert scanner.stats["last_stock_count"] == 2
        scanner.process_signals(events)
    web.change({"action":"remove","code":"000001"})
    data = web.snapshot()
    assert len(data["stocks"]) == 1
    event, = data["alerts"]
    assert event["notified"] and event["stock_code"] == "000001"


def test_web_uses_skill_guard_once_per_quote(web):
    event, = web.snapshot()["alerts"]
    assert event["condition"] == "价格 ≥ 101.00 元"
    assert event["quote_time"] == "2026-12-16T10:30:00"
    web.last_fetch = 0
    assert web.snapshot()["alerts"] == [event]
    assert web.log.get_today_summary()["total_signals"] == 1


def test_cli_owns_alerts_while_running(web):
    with patch.object(web, "cli_active", return_value=True):
        result = web.snapshot()
        assert result["stocks"][0]["last"] == 102
        assert result["alerts"] == []


@pytest.mark.parametrize("hour,minute", [(8,50), (12,15), (15,30)])
def test_outside_session_is_read_only(web, hour, minute):
    with patch("src.web.datetime") as clock:
        clock.now.return_value = NOW.replace(hour=hour, minute=minute)
        data = web.snapshot()
        assert data["stocks"][0]["last"] == 102 and data["phase"] != "交易中"
        assert not data["alerts"]


def test_stale_and_future_quotes_do_not_trigger(web):
    for delta in [-86400, -300, 500]:
        web.scan([quote(at=NOW + timedelta(seconds=delta))], NOW)
    assert not web.history()
    assert market_phase(NOW.replace(month=2, day=16)) == "休市"


def test_unavailable_provider_keeps_history_and_no_fake_events(web):
    original = web.snapshot()
    web.last_fetch = 0
    with patch("src.quotes.quotes", side_effect=requests.Timeout):
        failed = web.snapshot()
    assert failed["error"]
    assert failed["stocks"] == original["stocks"]
    assert failed["alerts"] == original["alerts"]


def test_five_minute_rule_uses_quote_time_not_refresh_frequency(web):
    web.change({"action":"edit","code":"603986","rules":dict(RULES,target_price=None,five_min_gain=2)})
    for i, price in enumerate([100,102,102,102,102,103]):
        now = NOW + timedelta(minutes=i)
        web.scan([quote(price=price,at=now)],now)
    assert any("3.00%" in event["reasons"][0] for event in web.history()
               if event.get("condition") == "5分钟涨跌 ≥ 2.00%")


def test_independent_volume_rule_survives_scoring_threshold(web):
    web.change({"action":"edit","code":"603986","rules":dict(RULES,target_price=None,volume_ratio=1.5)})
    web.scan([{**quote(), "量比": 1.7}], NOW)
    event, = web.history()
    assert event["condition"] == "量比 ≥ 1.50 倍"


def test_bad_config_input_does_not_mutate_watchlist(web, config_path):
    previous = config_path.read_bytes()
    for value in (-1, 0, float("inf"), float("nan"), True, "123"):
        with pytest.raises(ValueError):
            web.change({"action":"edit","code":"603986","rules":dict(RULES,volume_ratio=value)})
    with pytest.raises(ValueError):
        validate_rules(dict(RULES,stop_loss=112))
    with pytest.raises(ValueError):
        web.change({"action":"remove","code":"1234"})
    assert previous == config_path.read_bytes()


def test_empty_fetch_activates_scanner_backoff(web):
    with patch("src.quotes.quotes", return_value=[]) as fetch:
        assert web.scanner.scan_once() == []
        assert web.scanner.scan_once() == []
        assert fetch.call_count == 1
        assert web.scanner.stats["errors"] == 1
