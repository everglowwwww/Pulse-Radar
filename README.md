<h1 align="center">PulseRadar</h1>
<p align="center">你忙你的，我来盯盘。<br>Automatic watchlist monitoring and alerts for A-shares.</p>
<p align="center">
  <a href="https://everglowwwww.github.io/Pulse-Radar/showcase/">产品介绍</a> ·
  <a href="https://everglowwwww.github.io/Pulse-Radar/">在线模拟体验</a> ·
  <a href="https://everglowwwww.github.io/Pulse-Radar/showcase/#film">18 秒宣传片</a> ·
  <a href="展示素材/01-作品图集/图集总览.jpg">六张作品图</a> ·
  <a href="https://everglowwwww.github.io/Pulse-Radar/showcase/media/walkthrough.mp4">42 秒实录</a>
</p>

[![PulseRadar 自选股自动盯盘](web/showcase/media/watch/1.webp)](https://everglowwwww.github.io/Pulse-Radar/showcase/)

## 你忙你的，我来盯盘。

PulseRadar 是一款 A 股自选股自动盯盘工具。先设好价格、涨速或量比条件，它会在交易时段定时检查行情。收到提醒，看一眼就知道哪只股票、哪个指标越了线。忙完了，还能回到分时图上查看当时的记录。

### 《看一眼》 · 我在画这条线，它在盯另一条。

在这次模拟中，我给招商银行设了 3.75 倍的量比提醒，接着画美术馆的檐口。14:36，量比升到 4.12 倍。看完提醒，我接着画完刚才那一笔。

[![从画图到量比越线，再到收到提醒的模拟片段](展示素材/02-宣传片/项目预览.gif)](https://everglowwwww.github.io/Pulse-Radar/showcase/#film)

[观看有声宣传片](https://everglowwwww.github.io/Pulse-Radar/showcase/#film) · [高清 MP4](展示素材/02-宣传片/看一眼-18秒-高清.mp4) · [浏览六张作品图](https://everglowwwww.github.io/Pulse-Radar/showcase/#explore)

<details>
<summary>展开图集 · 点击图片查看 1920 × 1200 原图</summary>

| 01　自动盯盘 | 02　设定提醒 |
| --- | --- |
| [![雷达](web/showcase/media/watch/1.webp)](展示素材/01-作品图集/PNG/01-自动盯盘.png) | [![设定量比 3.75 倍](web/showcase/media/watch/2.webp)](展示素材/01-作品图集/PNG/02-设定提醒.png) |
| 03　专心画图 | 04　量比越线 |
| [![画出檐口](web/showcase/media/watch/3.webp)](展示素材/01-作品图集/PNG/03-专心画图.png) | [![量比达到 4.12 倍](web/showcase/media/watch/4.webp)](展示素材/01-作品图集/PNG/04-量比越线.png) |
| 05　收到提醒 | 06　继续工作 |
| [![模拟提醒](web/showcase/media/watch/5.webp)](展示素材/01-作品图集/PNG/05-收到提醒.png) | [![完成美术馆模型](web/showcase/media/watch/6.webp)](展示素材/01-作品图集/PNG/06-继续工作.png) |

</details>

影片中的绘图与通知为视觉演绎。[操作实录](https://everglowwwww.github.io/Pulse-Radar/showcase/media/walkthrough.mp4)展示模拟版的站内提醒与复盘流程，介绍页播放器可切换至带中文字幕的版本。

[在线体验](https://everglowwwww.github.io/Pulse-Radar/) 只使用模拟数据，休市时也能试用。添加招商银行，点击「模拟异动」，打开通知查看触发条件，再保存复盘。记录只保存在当前浏览器。

运行 `python3 scripts/package_showcase.py` 可生成独立网页和展示素材包。详见[作品集交付与预览](docs/PORTFOLIO.md)、[素材说明](展示素材/素材说明.md)和[产品展示 SOP V2.0](docs/PRODUCT_SHOWCASE_SOP.md)、[制作工程](design/README.md)与[迭代记录](design/选片记录.md)。

## 本机 Web 界面

在项目根目录启动双模式服务。使用项目现有的 Python 环境时可运行 `.venv/bin/python -m src.main web`，首次安装可使用下面的命令。

```bash
cp -n config.example.json config.json
uv sync
uv run python -m src.main web
```

打开 [本机界面](http://127.0.0.1:4173/)，在右上角切换行情模式。服务仅监听 127.0.0.1。可以通过 `web --port 4180` 指定其他端口。

- [真实行情](http://127.0.0.1:4173/?demo=0) 读取本机 `config.json` 和异动日志。输入沪深 A 股名称、代码或拼音搜索。添加、取消关注和保存提醒直接同步到 Skill。除了综合异动评分，还能独立设置目标价、下方提醒价、量比和 5 分钟涨幅。个股附加条件可以留空。
- [本机模拟](http://127.0.0.1:4173/?demo=1) 强制以模拟模式打开。也可直接打开 [web/index.html](web/index.html) 离线使用。搜索「招商银行」，确认关注后点击「模拟异动」，再点击「查看原因」和「复盘反馈」。点击右上角头像可重置模拟数据。
- 默认入口记住上次切换的模式。演示数据、真实行情的已读状态与两种模式的复盘笔记分别保存在当前浏览器中，按访问地址隔离。演示不读写真实配置和异动日志。

真实模式使用腾讯财经报价、分钟成交数据与不复权日线。分时显示交易时段，5 日、1 月、3 月各取最近 5、22、66 个交易日。界面标注报价时间，数据可能延迟。交易期间网页约每 60 秒请求一次行情，休市仅显示最近报价。延迟超过 3 分钟的报价不触发新提醒。

在真实模式下保持网页打开，网页会调用 Python 的自选股检测逻辑，将异动写入 `output/pulse-radar-YYYY-MM-DD.json`。浏览器休眠可能影响刷新。若还需关页后持续扫描，可按下文启动独立的 `start` 进程。检测到该进程后，网页展示其日志，扫描周期由 `poll_interval` 决定，当前配置为 300 秒。桌面通知由独立进程负责。切到演示模式不停止已启动的独立进程。

## Python 监控工具

独立后台进程按设定的间隔检查自选股，记录异动，也支持周期行情播报。示例配置每 5 分钟扫描一轮。桌面通知依赖本机环境与系统权限，真实交易时段的送达情况仍待验收。

## 核心能力

**行情获取**　通过腾讯财经接口（`qt.gtimg.cn`）批量获取自选股的价格、涨跌幅、成交量、成交额、量比和换手率等指标。

**异动检测**　按配置检查多种信号。

- 涨速异动：涨速 > 2%/min 且量比 > 1.5（排除缩量假突破）
- 量比突变：突然放量（量比 > 3），捕捉资金异动的早期信号
- 目标价到达：价格触及预设目标价时推送 🎯 提醒
- 止损预警：跌破预设止损线时推送 🚨 预警
- VWAP 突破：放量上穿成交量加权均价线

**7 维买点分析** — 每轮播报对每只自选股进行多维度买点评估（涨跌幅位置、量比资金参与度、换手率流动性、分时强度、涨速动能、5 分钟趋势、资金流向），给出 🟢🟡⚪🔴 四档综合建议。

**智能运行管理** — 仅交易日 09:25-15:05 运行，非交易时间自动暂停，15:05 收盘后自动停止并推送收盘汇总。内置节假日判断，无需手动管理。

## 通知效果

每 5 分钟推送一轮自选股行情，每只股票一条独立通知：

```
⭐ 中矿资源 +9.99% · 58.99
成交 34.8万手 · 20.5亿 | 量比 2.2 | 换手 5.1%
—— 🟢 多维共振，可考虑介入
✅ 量比 2.2 放量配合
```

```
⭐ 🎯 到达目标价 · 兆易创新
当前涨幅 +5.2% (603986)
交易量是平时的 4.3 倍
明显异动 (78分)
```

## 快速开始

### 环境要求

- Python 3.12+
- [uv](https://github.com/astral-sh/uv)（Python 包管理器）
- macOS（桌面通知依赖 `catdesk notify` 或 `osascript`）

### 安装

```bash
# 安装 uv（如果还没有）
curl -LsSf https://astral.sh/uv/install.sh | sh

# 克隆项目
git clone https://github.com/everglowwwww/Pulse-Radar.git
cd Pulse-Radar
cp -n config.example.json config.json

# 安装依赖
uv sync
```

### 配置自选股

本机的 `config.json` 已从版本控制中排除。通过本机网页添加关注，也可以编辑 `watchlist.stocks`。

```json
{
  "watchlist": {
    "stocks": [
      {
        "code": "603986",
        "name": "兆易创新",
        "stop_loss": 85.0,
        "target_price": 120.0
      },
      {
        "code": "002240",
        "name": "盛新锂能",
        "stop_loss": null,
        "target_price": null
      }
    ]
  }
}
```

每只股票可选设 `target_price`（目标价，到达时推送提醒）和 `stop_loss`（止损价，跌破时推送预警）。

### 启动

```bash
# 前台启动（推荐调试时使用，Ctrl+C 停止）
uv run python -m src.main start --foreground --verbose

# 后台启动
uv run python -m src.main start

# 查看运行状态
uv run python -m src.main status

# 停止
uv run python -m src.main stop

# 查看今日异动汇总
uv run python -m src.main today
```

### 自选股管理

```bash
# 添加自选股
uv run python -m src.main watch 603986 --name 兆易创新 --target-price 120.0 --stop-loss 85.0

# 移除自选股
uv run python -m src.main unwatch 603986

# 查看自选股列表
uv run python -m src.main watchlist
```

## 配置说明

`config.json` 完整配置项：

| 配置项 | 默认值 | 说明 |
|-------|--------|------|
| `poll_interval` | 300 | 轮询间隔（秒），即两次拉取之间的最小间隔 |
| `push_threshold` | 60 | 异动信号推送阈值（0-100），越高越严格 |
| `sensitivity` | medium | 灵敏度预设（low / medium / high） |
| `auto_stop_after_close` | true | 15:05 收盘后是否自动停止 |
| `watchlist_report_interval` | 300 | 行情播报间隔（秒） |
| `output_dir` | ./output | 运行时输出目录（日志、PID、状态文件） |

灵敏度说明：
- **high** — 更多推送，涨速阈值 1.5%/min，适合积极交易者
- **medium** — 平衡模式，涨速阈值 2%/min（默认）
- **low** — 只推送最强信号，涨速阈值 3%/min，适合低频关注

## 项目结构

```
Pulse-Radar/
├── config.example.json      # 不含个人自选股的配置模板
├── config.json              # 本机运行配置，不提交
├── pyproject.toml            # Python 项目配置
├── src/
│   ├── main.py               # CLI 入口（start/stop/status/today/watch）
│   ├── scanner.py             # 核心引擎（数据拉取、扫描循环、自动停止）
│   ├── signals.py             # P0 信号检测（涨速异动、量比突变）
│   ├── signals_p1.py          # P1 信号检测（VWAP 突破、板块共振、封单强度）
│   ├── scoring.py             # 综合评分系统（信号融合、置信度调整）
│   ├── filters.py             # 股票过滤器（排除 ST、低市值、低流动性）
│   ├── watchlist.py           # 自选股管理（WatchlistManager + WatchlistGuard）
│   ├── watchlist_report.py    # 行情播报 + 7维买点分析
│   ├── notifier.py            # 通知推送（桌面通知、大象消息、声音提醒）
│   ├── logger.py              # 异动日志记录
│   ├── holidays.py            # A 股交易日历（节假日判断）
│   └── config_validator.py    # 配置文件校验
├── tests/                     # 单元测试
├── docs/
│   ├── DEPLOYMENT.md          # 跨平台部署方案（Cursor/Codex/服务器）
│   └── FEISHU_PLAN.md         # 飞书通知开发方案
└── output/                    # 运行时输出（日志、PID、状态，已 gitignore）
```

## 数据来源

使用腾讯财经 API（`qt.gtimg.cn`），无需 API Key，无需注册，公开免费。每次请求返回 88 个字段，覆盖价格、成交量、量比、换手率、市盈率、市净率、流通市值等完整行情数据。

当前配置下（5 只自选股，5 分钟轮询），每天仅约 48 次 HTTP 请求，远低于任何反爬阈值。

## 跨平台部署

PulseRadar 的核心逻辑（数据拉取、信号检测、行情分析）完全独立，不依赖任何 AI Agent 平台。与 CatDesk 的耦合仅限于 `notifier.py` 中的桌面通知调用，替换为 `osascript`（macOS 原生）或飞书 Webhook 即可在任何环境运行。

详见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — 覆盖独立运行、Cursor/Windsurf/Codex 部署、服务器 systemd 部署等方案。

详见 [docs/FEISHU_PLAN.md](docs/FEISHU_PLAN.md) — 飞书群机器人通知的完整开发方案（含代码）。

## 免责声明

本工具仅供个人学习和研究使用。提醒反映当时的指标和检测规则，**不构成任何投资建议**。股市有风险，投资需谨慎。数据来源为公开免费接口，请遵守相关服务条款，控制请求频率。

## License

MIT
