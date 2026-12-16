"""Build the visitor-only web app and the portfolio handoff without using real user data."""

from pathlib import Path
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
FILMS = {
    "motion-reel.mp4": "快速预览-12秒.mp4",
    "walkthrough.mp4": "完整演示-42秒.mp4",
    "walkthrough.zh.vtt": "完整演示-42秒.zh.vtt",
}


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
    for name in ("cover.jpg", "rule.jpg", "alert.jpg", "reason.jpg", "feedback.jpg", *FILMS):
        yield "showcase/media/" + name, (MEDIA / name).read_bytes()


def package():
    DIST.mkdir(exist_ok=True)
    with ZipFile(DIST / "PulseRadar-Web.zip", "w", ZIP_DEFLATED) as site:
        for name, data in web_files():
            target = DIST / "pulse" / name
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(data)
            site.writestr(name, data)
    with ZipFile(DIST / "PulseRadar-展示素材.zip", "w", ZIP_DEFLATED) as assets:
        def add(path, name):
            assets.write(path, "展示素材/" + name)

        for ext in ("图片/*.jpg", "视频/*.mp4", "动图/*.gif", "*.md",
                    "作品集接入/pulse/*.webp", "作品集接入/pulse.json", "作品集接入/product-grid.css"):
            for path in sorted(KIT.glob(ext)):
                add(path, path.relative_to(KIT).as_posix())
        add(SHOW / "pulse.css", "作品集接入/pulse.css")
        for name, label in STILLS.items():
            add(MEDIA / (name + ".jpg"), "图片/" + label + ".jpg")
        for name, label in FILMS.items():
            add(MEDIA / name, "视频/" + label)
            add(MEDIA / name, "作品集接入/pulse/" + name)
        for path in sorted((DIST / "作品集预览").glob("*.jpg")):
            add(path, "作品集接入/排版预览/" + path.name)
        add(WEB / "radar.svg", "图片/radar.svg")
    for name in ("PulseRadar-Web.zip", "PulseRadar-展示素材.zip"):
        with ZipFile(DIST / name) as archive:
            assert archive.testzip() is None
            print(name, len(archive.namelist()), "files")


if __name__ == "__main__":
    package()
