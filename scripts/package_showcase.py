"""Build the visitor-only web app and the portfolio handoff without using real user data."""

import json
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
SHOW = WEB / "showcase"
MEDIA = SHOW / "media"
KIT = ROOT / "展示素材"
DIST = ROOT / "dist"
STILLS = {
    "monitor": "01-盘中雷达",
    "rule": "02-添加关注",
    "alert": "03-异动通知",
    "reason": "04-查看原因",
    "feedback": "05-复盘反馈",
    "review": "06-我的复盘",
}
GALLERY = tuple(f"watch/{i}.webp" for i in range(1, 7))
FILMS = ("watch/film.mp4", "walkthrough.mp4", "walkthrough.zh.vtt")
ALBUM = KIT / "01-作品图集"
PROMO = KIT / "02-宣传片"
DEMO = KIT / "03-操作实录"
SHOTS = KIT / "04-界面截图"
HANDOFF = KIT / "05-作品集接入"
BUNDLE = KIT / "PulseRadar-展示素材.zip"


def kit_files():
    """Only the approved edition, with matching copies for each destination."""
    work = json.loads((HANDOFF / "pulse.json").read_text(encoding="utf-8"))
    chapters = work["chapters"]
    if len(chapters) != len(GALLERY) or work["cover"] != chapters[0]["file"]:
        raise ValueError("Unexpected chapter count or cover")
    films = [f[k] for f in work["films"] for k in ("file", "captions") if k in f]
    if films != ["pulse/" + name for name in FILMS]:
        raise ValueError("Check film and caption paths in pulse.json")

    files = [
        KIT / "素材说明.md", KIT / "分享文案.md", ALBUM / "图集总览.jpg", ALBUM / "看图.html",
        PROMO / "看一眼-18秒-高清.mp4", PROMO / "项目预览.gif",
        HANDOFF / "pulse.json", HANDOFF / "product-grid.css",
    ]

    def include(source, *copies):
        content = source.read_bytes()
        for path in copies:
            if path.read_bytes() != content:
                raise ValueError(f"{path} differs from {source}")
            files.append(path)

    for i, (chapter, name) in enumerate(zip(chapters, GALLERY), 1):
        if chapter["file"] != "pulse/" + Path(name).with_suffix("").as_posix():
            raise ValueError(f"Check chapter {i} in pulse.json")
        stem = f"{i:02}-{chapter['title']}"
        files.append(ALBUM / "PNG" / (stem + ".png"))
        include(MEDIA / name, ALBUM / "WebP" / (stem + ".webp"), HANDOFF / "pulse" / name)
    include(MEDIA / "cover.jpg", PROMO / "宣传片封面.jpg")
    include(MEDIA / "alert.jpg", DEMO / "实录封面.jpg")
    include(SHOW / "pulse.css", HANDOFF / "pulse.css")
    include(WEB / "radar.svg", HANDOFF / "radar.svg")
    for name, path in zip(FILMS, (PROMO / "看一眼-18秒-网页.mp4",
                                  DEMO / "操作实录-42秒.mp4", DEMO / "操作实录-42秒.zh.vtt")):
        include(MEDIA / name, path, HANDOFF / "pulse" / name)
    for key, label in STILLS.items():
        include(MEDIA / (key + ".jpg"), SHOTS / "桌面" / (label + ".jpg"))
        files.append(SHOTS / "手机" / (label + ".jpg"))
    for folder, labels in (
        ("介绍页", ("产品介绍页-桌面", "产品介绍页-手机", "介绍页全览", "介绍页全览-手机")),
        ("样机", ("项目封面", "样机-首屏", "样机-监控台", "样机-异动原因")),
    ):
        files.extend(SHOTS / folder / (label + ".jpg") for label in labels)
    return sorted(files)


def package_kit():
    tmp = BUNDLE.with_suffix(".zip.tmp")
    files = kit_files()
    with ZipFile(tmp, "w", ZIP_DEFLATED, compresslevel=2) as assets:
        for path in files:
            assets.write(path, path.relative_to(ROOT).as_posix())
    with ZipFile(tmp) as assets:
        if len(set(assets.namelist())) != len(files) or assets.testzip() is not None:
            raise ValueError("Invalid showcase archive")
    tmp.replace(BUNDLE)
    # Retain the previous download location for local handoff scripts.
    copyfile(BUNDLE, DIST / BUNDLE.name)
    print(BUNDLE.name, len(files), "files")


def web_files():
    # The build has no live client, mode selector, CLI, configuration or logs.
    entry = (WEB / "index.html").read_text(encoding="utf-8")
    entry = entry.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-portfolio>')
    entry = entry.replace("<head>", """<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'">""")
    entry = entry.replace('  <script defer src="live.js"></script>\n', "")
    start = entry.index('        <div class="mode"')
    end = entry.index('        <button data-do="unread"', start)
    entry = entry[:start] + '        <div class="mode"></div>\n' + entry[end:]
    if "data-portfolio" not in entry or "live.js" in entry or 'data-id="live"' in entry:
        raise ValueError("Visitor app must be built without the live client")
    yield ".nojekyll", b""
    yield "index.html", entry.encode("utf-8")
    for name in ("app.js", "market.js", "styles.css", "radar.svg"):
        yield name, (WEB / name).read_bytes()
    for name in ("index.html", "page.js", "page.css", "pulse.css"):
        yield "showcase/" + name, (SHOW / name).read_bytes()
    for name in ("cover.jpg", "alert.jpg", *GALLERY, *FILMS):
        yield "showcase/media/" + name, (MEDIA / name).read_bytes()


def package():
    DIST.mkdir(exist_ok=True)
    # Clean only discontinued files generated by the previous build.
    for old in ("rule.jpg", "reason.jpg", "feedback.jpg", "motion-reel.mp4"):
        (DIST / "pulse/showcase/media" / old).unlink(missing_ok=True)
    with ZipFile(DIST / "PulseRadar-Web.zip", "w", ZIP_DEFLATED) as site:
        for name, data in web_files():
            target = DIST / "pulse" / name
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(data)
            site.writestr(name, data)
    with ZipFile(DIST / "PulseRadar-Web.zip") as site:
        if site.testzip() is not None:
            raise ValueError("Invalid site archive")
        print("PulseRadar-Web.zip", len(site.namelist()), "files")
    package_kit()


if __name__ == "__main__":
    package()
