# PulseRadar 制作工程归档验收

2026-12-18 · 基线为 e91f577 · 本次保存制作过程与复刻方法。

## 保存范围

design 下共 42 个文件，含早期三帧、三张精制关键帧、16 秒初剪、18 秒采用版和六张图集的源码、五张底图、提示词、原声脚本、审阅页与独立依赖锁文件。docs/WATCH_FILM.md 保留最初讨论。历史说明前补上版本状态和当前入口，原相对路径继续使用。

新增工程总索引，补齐三帧草稿说明，在 README 和作品集交付文档加入入口。生成的 build、output、制作虚拟环境和 node_modules 保持本机可重建。

## 干净副本复刻

从基线 Git 归档创建临时副本，只复制本轮 design 源文件，未带入原来的 build、output 或 node_modules。用锁文件安装依赖后执行以下步骤。

| 检查 | 结果 |
| --- | --- |
| npm ci --prefix design | 官方 npm 源安装成功，Playwright 1.62.1、Sharp 0.35.6 |
| watch/export.cjs、watch-v2/render.cjs、watch-v2/bundle.sh | 两轮各三张关键帧和带初稿对照的离线包重新生成，ZIP 完整性通过 |
| film-a/layers.cjs、film-b/drawing.cjs | 从本地模拟界面和源画板提取控件、曲线与绘图图层成功 |
| gallery-a/render.cjs、check.cjs | 六张 PNG 和 WebP 均为 1920 × 1200，320、390、844、1440 宽度的浏览与交互检查通过 |
| gallery-a/bundle.sh | 14 项离线审阅包通过文件清单、CRC 与内容哈希校验 |
| Swift / Metal 合成器 | 编译成功。第一版抽查帧 0、360、600、959，第二版抽查帧 0、270、480、720、1079，均输出 320 × 200 RGBA |
| film-a/sound.py | 两版原声重新生成，分别 16 和 18 秒、48 kHz、双声道，峰值约 −1.77 dBFS |
| 源文件 | JavaScript、Shell、Python 语法检查通过，文档本地链接完整 |
| 项目回归 | 77 项测试通过 |

本机验证环境为 Apple Silicon macOS、Chrome、Node.js v24.14.1、Swift 6.4.2、Python 3 与 NumPy 2.4.1。首轮使用本机默认镜像安装过慢，锁文件改用官方 npm 下载地址后完成安装。

图集总览已目视复查，另外对六张复刻 PNG 与正式版解码后逐像素比较，全部一致。部分导出文件的字节哈希不同，比较采用解码后的像素。源底图保持原字节。

## 验证范围

本轮没有重跑两版高清影片的全部帧和最终 MP4 编码，也没有做真机试听。影片验证覆盖干净图层、Metal 编译与抽查帧、原声生成，完整导出命令仍见各版说明。正式图集、影片与线上部署继续使用已采用版本。

个人网站无需参与上述复刻流程。各 portfolio.cjs 保留当时的只读套版方式，未在本轮重新套版。当前个人站接入验收另见产品展示说明。

## 五张底图的 SHA-256 前 16 位

| 文件 | 哈希 |
| --- | --- |
| watch-v2/plates/dial.png | e6759e25c6058672 |
| watch-v2/plates/edge.png | ff01a501bdb9f58d |
| watch-v2/plates/paper.png | bd6bee52f207207e |
| gallery-a/plates/scale.png | 52076a6ca131d929 |
| gallery-a/plates/museum.png | cbf08bacfd45f857 |

以上路径相对 design。完整工程和本轮改动以本报告所在提交为准，发布后的远端文件树另行核对。
