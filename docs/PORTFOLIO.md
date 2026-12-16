# PulseRadar 作品集交付

## GitHub Pages 入口

- [产品介绍](https://everglowwwww.github.io/Pulse-Radar/showcase/) · [模拟体验](https://everglowwwww.github.io/Pulse-Radar/)
- 源码和展示素材存放在 `main`。Pages 从 `gh-pages` 根目录发布，该分支只有 `web_files()` 明确列出的静态资源，没有本机配置、行情客户端、Python 服务或日志。
- 更新时先在 `main` 上测试并提交源码，执行 `python3 scripts/prepare_pages.py` 生成本地发布提交，再执行 `git push origin main gh-pages`。如其他人已更新发布分支，请先同步该分支。发布脚本不启动网络请求。

## 产品状态与呈现目标

本机版已连接原有 Skill，支持真实行情、模拟行情、异动记录与复盘。模拟流程已验证，可以用于作品集。真实交易时段仍需实测自动触发、去重、后台扫描交接和桌面通知。发布模拟体验与真实盘中验收可以分别推进。

沿用 Design Collector 的介绍页、可操作体验和可复用素材三层结构。访客首先看懂什么时候值得中断工作，接着试着调节阈值，最后可以自己触发提醒并记录一次反馈。橙色雷达负责品牌识别，炭灰色双旋钮监视器用于作品集陈列。

| 场景 | 建议内容 |
| --- | --- |
| 作品列表 | 放在「产品与交互」第二项。以雷达首屏为封面，和 Design Collector 并列 |
| 作品详情 | 先看监控台，再看设置、触发、证据、复盘及保存结果。保留 12 秒精简版与 42 秒带字幕版 |
| 产品介绍页 | 动态雷达、同步四步讲解的样机、量比回放、自动播放的短片和常见问题 |
| 模拟体验 | 搜索 600036，量比设为 3.75 倍，确认关注，点击模拟异动，查看原因并加入复盘。首次演示为 4.12 倍，再次体验可点头像重置 |
| 本机版 | 服务单独启动，数据与访客版分开。真实行情和 CLI 通知均不随网页发布 |

## 自动演示与手动控制

样机的 12 秒预览与下方的 42 秒影片进入视口后静音循环，离开视口或切换到其他标签页时暂停。点击操作步骤可定格对应界面，点「播放预览」继续。手动暂停影片后，滚回影片区域不会自动重启。

量比回放展示模拟读数越过提醒线时的状态变化。操作滑块后读数固定在 4.12 倍，便于逐档比较。点击「重置」恢复默认阈值与回放。

顶部按钮可暂停全页自动动效。系统开启「减少动态效果」时默认暂停，仍可手动播放。浏览器限制自动播放时可使用样机按钮或原生视频控件。

## 打包和本地预览

在仓库根目录运行。仅打包和预览时使用 Python 标准库即可。

```sh
python3 scripts/package_showcase.py
python3 -m http.server 4174 --bind 127.0.0.1 --directory dist/pulse
```

- [介绍页](http://127.0.0.1:4174/showcase/) 和 [模拟体验](http://127.0.0.1:4174/) 使用同一份静态发布包。访客版独立保存到 `pulse-radar.portfolio.v1`。强制添加 `?demo=0` 也不会请求本机 API。
- `dist/PulseRadar-Web.zip` 可解压到静态站点。保留目录结构，建议支持 MP4 字节范围请求和 `text/vtt` 字幕类型。
- `dist/PulseRadar-展示素材.zip` 含图片、影片、字幕、GIF、中英文文案与 V2 接入文件。详见[素材说明](../展示素材/素材说明.md)。
- 发布后运行 `SHOWCASE_URL=https://everglowwwww.github.io/Pulse-Radar/showcase/ node scripts/showcase.cjs --check-only` 验证域名、字幕、手机播放和模拟流程。个人作品集主站另行接入。

## 重新录制与验证

本地已有成片和配图。界面有变化时再运行录制脚本，需要 Node.js、可被 Node 加载的 Playwright 和 Sharp、本机 Chrome，以及带 libx264 的 FFmpeg。可通过 `FFMPEG` 指定可执行文件，默认使用 `.venv` 中的 `imageio-ffmpeg`。这些都是开发工具，不是网站运行依赖。

1. `node scripts/record-demo.cjs` 操作实际界面并导出桌面图、移动图、主片、短片和 GIF。更新脚本时间轴后同步修改 `web/showcase/media/walkthrough.zh.vtt`。
2. 用静态服务器提供 `web/`，再运行 `node scripts/showcase.cjs --movie` 验证六种宽度、导出首屏、长图、WebP 和样机视频。默认网址为 `http://127.0.0.1:4174/showcase/`，可用 `SHOWCASE_URL` 覆盖。
3. 如有 V2 主站本地副本，可选运行 `node scripts/preview-portfolio.cjs "/path/to/portfolio"`。脚本只在无头浏览器内加载本地静态资源并合并展示数据，将对照图写入 `dist/作品集预览/`。打包时自动纳入素材包。
4. 重新打包，改用 `dist/pulse` 启动静态服务。`node scripts/showcase.cjs --check-only` 复测最终发布包，检查访问过程没有行情请求、可播放两段影片、字幕可用、模拟记录刷新后保留。

原有双模式服务仍使用 `python -m src.main web` 和 4173 端口，无需启动即可演示作品。
