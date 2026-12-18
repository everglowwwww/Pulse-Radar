# PulseRadar · 《看一眼》关键画面 v0.3

历史精制关键帧，三张底图、字版与曲线路径被影片和图集继续复用。下文保留首轮审阅说明，当前成品见[正式交付](../../docs/PORTFOLIO.md)。环境安装见[工程总索引](../README.md)。

首轮精制审片，正式素材和线上页面保持原样。对应[分镜方案](../../docs/WATCH_FILM.md)第 1、4、5 镜。以白色建筑模型取代初稿的灰色轴测图，橙色檐口和指标线相接。先读桌面原图，再用作品集模板检查列表和手机详情。

## 看图

本地打开 `build/watch-v2/index.html`，可用左右键或滑动翻页，选「对照初稿」查看 v0.1。可在 `PulseRadar-关键画面.zip` 解压后离线浏览。新图为 1920 × 1200 的 PNG 和 WebP。小尺寸 JPG 只用于预览。

## 制作与来源

- [内置 image_gen 底图提示词](prompts.md)与原始结果在本目录。底图 1586 × 992，网页图层用 1920 × 1200 画板排版，以两倍像素渲染后导出。
- [画板](art.html)引用项目原有的 `web/radar.svg`。量比折线与提醒缩略图共用 SVG 路径。曲线形态、建筑设计与浮层为创意演绎。600036 招商银行、14:36、量比 4.12 倍、提醒线 3.75 倍取自公开模拟案例。提醒属于概念画面，未代表真实系统通知送达。
- 从项目根目录执行下列命令。依赖 Chrome、Node.js、Playwright、Sharp 和本机字体。套版脚本在浏览器内替换内容，仅读取个人网站文件。原有 12 秒、42 秒片仍留在模板中。

```sh
# 缺少 build/watch/1.webp 等第一轮导出时，先运行 node design/watch/export.cjs
node design/watch-v2/render.cjs
bash design/watch-v2/bundle.sh
node design/watch-v2/portfolio.cjs "../个人网站V2.0"
```
