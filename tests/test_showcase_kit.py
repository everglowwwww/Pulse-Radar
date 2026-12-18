"""Guard the self-contained review kit and the separate visitor-only site."""

import json
from pathlib import Path
import re

import pytest

from scripts import package_showcase as kit


def test_kit_contains_current_assets_and_resolvable_links():
    files = kit.kit_files()
    assert len(files) == len(set(files))
    assert all(p.is_file() and p.is_relative_to(kit.KIT) for p in files)
    assert {p.relative_to(kit.KIT).parts[0] for p in files} == {
        "素材说明.md", "分享文案.md", "01-作品图集", "02-宣传片", "03-操作实录",
        "04-界面截图", "05-作品集接入",
    }
    assert not any(p.suffix == ".zip" or "12秒" in p.name or "16秒" in p.name for p in files)
    for path in files:
        if path.suffix != ".md":
            continue
        for href in re.findall(r"\]\(([^)]+)\)", path.read_text(encoding="utf-8")):
            if href.startswith(("https://", "http://", "#")):
                continue
            target = path.parent / href
            assert target in files or any(target in item.parents for item in files), href


def test_kit_rejects_outdated_portfolio_image(monkeypatch, tmp_path):
    manifest = kit.HANDOFF / "pulse.json"
    (tmp_path / manifest.name).write_bytes(manifest.read_bytes())
    first = json.loads(manifest.read_text(encoding="utf-8"))["cover"]
    wrong = tmp_path / (first + ".webp")
    wrong.parent.mkdir(parents=True)
    wrong.write_bytes(b"stale")
    monkeypatch.setattr(kit, "HANDOFF", tmp_path)
    with pytest.raises(ValueError, match="differs from"):
        kit.kit_files()


def test_site_uses_only_web_media():
    site = dict(kit.web_files())
    for name in (*kit.GALLERY, *kit.FILMS):
        assert site["showcase/media/" + name] == (kit.MEDIA / name).read_bytes()
    assert all(Path(name).suffix not in {".zip", ".py", ".log", ".json"} for name in site)
    assert "live.js" not in site and b"live.js" not in site["index.html"]
