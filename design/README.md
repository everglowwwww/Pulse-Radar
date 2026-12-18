# PulseRadar 展示素材制作工程

2026-12-18 · 本目录保存《看一眼》的策划、底图、提示词、排版、动画和合成原声。正式交付见[作品集说明](../docs/PORTFOLIO.md)，通用方法见[产品展示 SOP V2.0](../docs/PRODUCT_SHOWCASE_SOP.md)。

## 从哪里开始

| 想做什么 | 打开哪个入口 | 采用状态 |
| --- | --- | --- |
| 看整体迭代与取舍 | [制作时间线](选片记录.md) | 按制作阶段保留历史结论 |
| 理解最初的故事与镜头 | [早期分镜讨论](../docs/WATCH_FILM.md) | 早期方案，最终时间码见第二版 |
| 看最初的三帧构图 | [watch](watch/README.md) | v0.1 历史草稿 |
| 复用雷达材质与三张精制画面 | [watch-v2](watch-v2/README.md) | v0.3，底图和路径被后续采用 |
| 研究初剪的镜头和原声 | [film-a](film-a/README.md) | 16 秒历史版本，也是第二版共用合成器 |
| 复刻当前宣传片 | [film-b](film-b/README.md) | 18 秒采用版，补足画图动作 |
| 复刻当前六张静态图 | [gallery-a](gallery-a/README.md) | 根据第二版影片重新构图的采用版 |

历史文档保留当时的评价与计划，各页顶部补充当前用途。目录名保持稳定，避免破坏跨版本依赖。成品、数据说明和公开入口以项目展示说明为准。

## 准备制作环境

以下命令均在仓库根目录执行。静态图片导出使用 Node.js、已安装的 Google Chrome 和 macOS 字体 Helvetica Neue、PingFang SC、Menlo。宣传片另需支持 Metal 的 Mac、Swift 编译器、Python 3、NumPy，以及支持 libx264 和 AAC 的 FFmpeg。其他系统可阅读工程，未验证完整渲染。

本目录的 package.json 和锁文件只管理制作工具。安装时不改产品运行依赖。

```sh
npm ci --prefix design
python3 -m venv .venv-media
.venv-media/bin/python -m pip install numpy
export PATH="$PWD/.venv-media/bin:$PATH"
```

FFmpeg 已在 PATH 时直接使用。否则设置环境变量 FFMPEG 指向本机可执行文件。不要将本机工具、字体文件或虚拟环境提交进仓库。当前工具版本见锁文件，其他系统组件版本随本轮复刻记录保存。

## 从空缓存重建

下列流程会覆盖对应 build 和 output 下的审阅文件。首次完整执行，后续按目标选择步骤。正式目录不会自动更新。

```sh
# 早期三帧和精制三帧，含初稿对照离线包
node design/watch/export.cjs
node design/watch-v2/render.cjs
bash design/watch-v2/bundle.sh

# 当前影片，共享图层由脚本重新提取
bash design/film-b/render.sh

# 当前图集，复用影片已生成的图层
node design/gallery-a/render.cjs
node design/gallery-a/check.cjs
bash design/gallery-a/bundle.sh
```

只做图集时，无需先渲染影片。先运行下面两行生成缺少的图层，再执行图集的三条命令。

```sh
node design/film-a/layers.cjs
node design/film-b/drawing.cjs
```

研究 16 秒初剪时运行 bash design/film-a/render.sh。影片脚本的 picture 参数复用已有基础图层，输出无声片后结束。audio 参数要求已有无声片，重做声音与两种 MP4。第一次使用应完整执行。原声以 48 kHz 立体声合成，不依赖第三方采样。

## 文件关系与输出

| 来源 | 使用方 | 生成位置 |
| --- | --- | --- |
| watch/frames.js | 早期构图与节奏研究 | build/watch/ |
| watch-v2/plates/ 与 art.html | 精制关键帧、两版影片、图集 | build/watch-v2/ |
| film-a/layers.cjs + web/index.html 模拟界面 | 输入控件图层、刻度、提醒、曲线路径 | build/film-a/layers/ |
| film-b/drawing.cjs + 上述曲线路径 | 钢笔、光标、建筑绘图图层 | build/film-b/ |
| film-a/render.swift、watch.metal、sound.py + film-b/studio.metal | 当前第二版宣传片 | output/宣传片/看一眼-v2/ |
| gallery-a/layout.html、stills.css、plates/ + 上述图层 | 六张图、总览与离线页 | output/图集/看一眼-v1/ |

build 和 output 均被 Git 忽略。源底图共五张，随工程保存。生成参数和来源见两份 prompts.md。字体按系统解析，换环境可能改变字形或渲染像素。重新生成的结果需与采用版视觉复核，再按项目清单选入正式目录。

套版脚本 portfolio.cjs 可选接收个人网站本地目录，只在浏览器请求层临时换图。它们保留当时的图集和影片逻辑，用于历史复查。查看旧版对照时先生成对应 build 文件。当前接入检查使用 scripts/preview-portfolio.cjs。默认复刻不依赖个人网站。

## 换项目时可以复用什么

- 雷达材质研究记录了留白、光源、黑钛与橙色刻度的配合，先替换底图再调整排版。
- 图表和建筑共享曲线路径，先固定切点、屏幕位置和运动方向，再设计遮挡与光线。
- 第二版通过选工具、落锚点、拖手柄和续画交代使用情境。换场景时也要拍清人在忙什么。
- 图集从影片抽取材质、主角和动作，再按单张信息重排。字体、产品名、读数、时间码和模拟语境需要一起更换。
- 工程里的银行、量比阈值和提醒是同一组模拟案例，绘图软件与建筑为演绎。换到真实项目时重新核实功能、素材来源和对外描述。

## 复刻验证记录

本轮验证见[工程归档验收](../docs/qa/showcase-engineering-2026-12-18.md)。其中列出从干净副本执行的项目和未覆盖范围。重新导出成品时，继续按各子目录的验收脚本和 SOP 检查。
