"""Tencent Finance data shared by the command-line scanner and local Web app."""

import json
import math
import re
from datetime import datetime
from zoneinfo import ZoneInfo

import requests

SHANGHAI = ZoneInfo("Asia/Shanghai")
CODE = re.compile(r"(?:60[0135]|68[89]|00[0123]|30[01])[0-9]{3}")
CHART_URL = "https://web.ifzq.gtimg.cn/appstock/app/"


def symbol(code):
    if not CODE.fullmatch(code):
        raise ValueError("请输入沪深 A 股的六位代码")
    return ("sh" if code.startswith("6") else "sz") + code


def _request(url, **params):
    response = requests.get(url, params=params, timeout=(3, 6))
    response.raise_for_status()
    return response


def number(value):
    result = float(value or 0)
    if not math.isfinite(result):
        raise ValueError("无效数值")
    return result


def parse_quotes(text, expected):
    rows = []
    for key, raw in re.findall(r'v_(\w+)="([^"]+)"', text):
        f = raw.split("~")
        if key not in expected or len(f) < 50 or f[2] != key[2:] or not f[1]:
            continue
        try:
            stamp = datetime.strptime(f[30], "%Y%m%d%H%M%S")
            if number(f[3]) <= 0 or number(f[4]) <= 0:
                continue
            rows.append({
                "代码": f[2], "名称": f[1], "行情时间": stamp.isoformat(),
                "最新价": number(f[3]), "昨收": number(f[4]), "今开": number(f[5]),
                "涨跌幅": number(f[32]), "涨跌额": number(f[31]),
                "最高": number(f[33]), "最低": number(f[34]),
                "成交量": int(number(f[36])), "成交额": number(f[37]) * 10000,
                "换手率": number(f[38]), "市盈率-动态": number(f[39]),
                "振幅": number(f[43]), "流通市值": number(f[44]) * 1e8,
                "总市值": number(f[45]) * 1e8, "市净率": number(f[46]),
                "量比": number(f[49]),
            })
        except (ValueError, OverflowError):
            continue
    return rows


def quotes(codes):
    keys = [symbol(code) for code in codes]
    rows = []
    for i in range(0, len(keys), 60):
        batch = keys[i:i+60]
        data = _request("https://qt.gtimg.cn/q=" + ",".join(batch))
        rows.extend(parse_quotes(data.content.decode("gb18030"), batch))
    return rows


def fresh(row, now):
    """Do not turn a cached close or a suspended quote into a new alert."""
    stamp = datetime.fromisoformat(row["行情时间"]).replace(tzinfo=SHANGHAI)
    return -60 <= (now - stamp).total_seconds() <= 180 and row["成交量"] > 0


def search(term):
    if CODE.fullmatch(term):
        return [{"code": r["代码"], "name": r["名称"]} for r in quotes([term])]
    if not re.fullmatch(r"[\w* ]{1,24}", term):
        return []
    text = _request("https://smartbox.gtimg.cn/s3/", v=2, q=term, t="all").content.decode("gb18030")
    hints = json.loads(text.split("=", 1)[1].strip().rstrip(";"))
    result = []
    for hint in hints.split("^"):
        parts = hint.split("~")
        if len(parts) >= 5 and CODE.fullmatch(parts[1]) and parts[0] in ("sh","sz") and parts[4] == "GP-A":
            result.append({"code": parts[1], "name": parts[2]})
    return result


def minute_series(code):
    key = symbol(code)
    payload = _request(CHART_URL + "minute/query", code=key).json()["data"][key]["data"]
    date = datetime.strptime(payload["date"], "%Y%m%d").date().isoformat()
    points = []
    last_volume = 0
    for entry in payload["data"]:
        label, price, total, *_ = entry.split()
        clock = int(label[:2])*60 + int(label[2:])
        if not (570 <= clock <= 690 or 780 <= clock <= 900):
            continue
        volume = number(total)
        if number(price) > 0:
            points.append([label[:2]+":"+label[2:], number(price), max(0, volume-last_volume)])
        last_volume = volume
    return {"date": date, "points": points}


def daily_series(code):
    key = symbol(code)
    # Unadjusted closes, in the same units as the watchlist quotes.
    data = _request(CHART_URL + "fqkline/get", param=f"{key},day,,,70,").json()["data"][key]
    return {"points": [[r[0], number(r[2]), number(r[5])] for r in data["day"] if number(r[2])>0]}
