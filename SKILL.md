---
name: pulse-radar
description: >-
  自选股盘中异动雷达。通过腾讯财经获取沪深 A 股行情，检测涨速、量比、VWAP 和价位信号。
  支持「打开雷达网页」「真实行情」「模拟行情」「作品集演示」，以及独立后台盯盘。
  当用户提到"开始盯盘""启动雷达""PulseRadar""停止盯盘""关闭雷达"
  "雷达状态""盯盘状态""今日异动""异动汇总""调整灵敏度"
  "盯住 XXX""关注 XXX""取消盯住""我的自选""盯梢列表"时使用。
  不用于盘前分析（用 market-radar）、个股交易建议、量化策略回测。
metadata:
  skillhub:
    creator: lipeilin06
---

# PulseRadar — AI 盘中异动雷达

## 运行位置

首次安装且没有本机配置时，执行 `cp -n config.example.json config.json`。个人自选股与通知设置只写入本机 `config.json`。

以本文件所在的项目根目录为工作目录。默认读取 `config.json`，相对输出目录基于配置文件所在目录解析，当前为 `./output`。下列命令使用项目虚拟环境，若尚未安装可先执行 `uv sync`，或用 `uv run python` 替代 `.venv/bin/python`。

## 网页和作品集模式

用户想打开可视化界面时，复用已启动的本机 PulseRadar Web 服务；若未启动，在项目根目录运行 `.venv/bin/python -m src.main web` 并保持进程运行。端口默认 4173，可通过 `--port` 指定其他端口。

- 打开网页时使用 `http://127.0.0.1:4173/`，真实行情使用 `http://127.0.0.1:4173/?demo=0`。
- 演示、模拟和作品集使用 `http://127.0.0.1:4173/?demo=1`。离线也可打开 `web/index.html`。模拟不操作实际自选股。
- 真实模式与命令行共用关注列表和日志。网页打开时会按交易时段轮询并检测异动。已有独立扫描进程时，网页读取它的异动记录。用户要求后台盯盘时使用下方启动流程。
- 真实模式下的附加规则保存在每个自选股的 `target_price`、`stop_loss`、`volume_ratio`、`five_min_gain`。网页里保存的修改会在独立扫描器下一轮读取。

## 用户指令映射

### 启动类

触发词：「开始盯盘」「启动雷达」「PulseRadar 启动」「start」

操作：
1. 先执行 `.venv/bin/python -m src.main status` 检查是否已在运行
2. 如果未运行，执行以下命令在后台启动（**必须用后台模式**）：
   ```bash
   mkdir -p output
   nohup .venv/bin/python -m src.main start --foreground > output/console.log 2>&1 &
   ```
3. 等待 2 秒后检查状态确认启动成功
4. 回复用户启动结果

### 停止类

触发词：「停止盯盘」「关闭雷达」「PulseRadar 停止」「stop」

操作：
1. 执行 `export PATH="$HOME/.local/bin:$PATH" && .venv/bin/python -m src.main stop`
2. 回复用户已停止

### 状态查询类

触发词：「雷达状态」「盯盘状态」「PulseRadar 状态」「status」

操作：
1. 执行 `export PATH="$HOME/.local/bin:$PATH" && .venv/bin/python -m src.main status`
2. 读取 `output/status.json` 获取详细信息
3. 以友好格式回复用户

### 今日异动汇总

触发词：「今日异动」「异动汇总」「today」

操作：
1. 执行 `export PATH="$HOME/.local/bin:$PATH" && .venv/bin/python -m src.main today`
2. 将结果以表格/列表形式回复用户

### 灵敏度调整

触发词：「调整灵敏度」「更敏感」「更迟钝」

操作：
1. 读取 `config.json`
2. 修改 `sensitivity` 字段（low / medium / high）
3. 告知用户需要重启雷达才能生效
4. 解释三个级别的差异：
   - high：更多推送，可能有更多噪音（涨速阈值 1.5%/min）
   - medium（默认）：平衡模式（涨速阈值 2%/min）
   - low：更少推送，只推送最强信号（涨速阈值 3%/min）

### 自选股管理

触发词：「盯住 XXX」「关注 XXX」→ 添加自选股
触发词：「取消盯住 XXX」「不再关注 XXX」→ 移除自选股
触发词：「我的自选」「盯梢列表」「自选股」→ 查看列表

操作：
```bash
export PATH="$HOME/.local/bin:$PATH"

# 添加自选股（需先查询股票代码和名称）
.venv/bin/python -m src.main watch <代码> --name <名称> [--target-price <目标价>] [--stop-loss <止损价>]

# 移除自选股
.venv/bin/python -m src.main unwatch <代码>

# 查看自选股列表
.venv/bin/python -m src.main watchlist
```

综合异动按自选股推送阈值筛选，默认 30 分。用户额外设置的监控条件独立触发。命令行添加、取消关注后，网页在下次获取行情时同步。

## 数据说明

1. 数据来自腾讯财经。区分报价时间和获取时间，休市或断连时不可将历史报价标为正在交易。
2. 按配置的 `poll_interval` 解释独立扫描周期，当前为 300 秒。网页独立检测时约每 60 秒刷新一次。
3. 信号来源为规则和评分。按日志展示触发原因，不将分数解释为预测概率或交易建议。
