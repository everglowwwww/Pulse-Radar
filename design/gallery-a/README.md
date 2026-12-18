# PulseRadar · 看一眼 · 静态图集 v1

当前采用的六张图源工程，编号 1–6 对应[正式交付](../../docs/PORTFOLIO.md)中的六张图。下文记录原审阅流程，输出目录继续用于复刻和审片。环境安装见[工程总索引](../README.md)。

按[第二版宣传片](../film-b/README.md)重排的六幅本地审阅图。打开 `output/图集/看一眼-v1/看一眼.html`，点击画面进入单张，使用左右键、按钮或滑动翻页。点击单张可看 PNG 原图，Esc 返回总览。

| 顺序 | 画面 | 处理 |
| --- | --- | --- |
| 01 | 自选股自动盯盘 | 沿用主视觉 A 的表圈，保留黑钛高光，强调单点扫光和产品名 |
| 02 | 设定提醒 | 将表圈转到另一侧拍微距。画面右侧提取模拟设置里的股票、量比和确认动作 |
| 03 | 专心画图 | 放大绘图工具、锚点和手柄，标明正在编辑的美术馆屋顶详图 |
| 04 | 量比越线 | 取同一檐口的暗色侧影，衔接量比曲线。三、四两张并排看时，两句文案互相呼应 |
| 05 | 收到提醒 | 檐口保留工作落点，浅色提醒卡同时展示 4.12 倍和 3.75 倍 |
| 06 | 继续工作 | 拉远看到完整的白色模型，以「你忙你的，我来盯盘。」收尾 |

模拟事件沿用影片里的招商银行 600036，14:36 量比 4.12 倍，提醒线 3.75 倍。行情曲线、设置、通知和绘图均为视觉演绎。建筑代表使用者在做的工作。实际功能仍由 42 秒操作实录和界面截图说明。

[两张新增底图与生成提示词](prompts.md) · [表圈微距](plates/scale.png) · [建筑全景](plates/museum.png) · [主视觉与曲线源文件](../watch-v2/art.html) · [绘图图层](../film-b/drawing.cjs)

## 复刻与校验

从仓库根目录运行，需要 Chrome、Node.js 能加载 Playwright 和 Sharp，以及 Python 3。排版使用 macOS 上的 Helvetica Neue、PingFang SC 和 Menlo。首次缺少图层缓存时先依次执行 `node design/film-a/layers.cjs` 与 `node design/film-b/drawing.cjs`。

```sh
node design/gallery-a/render.cjs
node design/gallery-a/check.cjs
bash design/gallery-a/bundle.sh
```

渲染按两倍采样输出六张 1920 × 1200 PNG 与同尺寸 WebP，写入本地审阅目录。ZIP 含两套图、总览和离线浏览页，核对文件列表与内容。脚本会覆盖本版审阅文件。

可选命令 `node design/gallery-a/portfolio.cjs ../个人网站V2.0` 在浏览器请求层临时替换作品图集，检查 1440 与 390 像素的列表和六张详情。试排截图在 `build/gallery-a/portfolio/`。现有视频入口和时长保持个人站原样。手机样机内时间、代码和角标较小，点开原图可读。
