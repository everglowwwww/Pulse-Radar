"""Create a local gh-pages commit from the visitor allowlist. Never check out or push."""
import os
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from package_showcase import ROOT, web_files


def git(*args, data=None, env=None):
    result = run(["git", *args], input=data, cwd=ROOT, env=env, capture_output=True)
    if result.returncode:
        raise SystemExit(result.stderr.decode().strip() or "Git command failed")
    return result.stdout.decode().strip()


def main():
    ref = "refs/heads/gh-pages"
    if git("branch", "--show-current") != "main":
        raise SystemExit("Build from main.")
    if git("status", "--porcelain", "--", "web", "scripts/package_showcase.py"):
        raise SystemExit("Commit changes to the website and package script before publishing.")
    if git("for-each-ref", "--format=%(worktreepath)", ref):
        raise SystemExit("gh-pages is checked out elsewhere.")
    previous = git("for-each-ref", "--format=%(objectname)", ref)
    parent = previous or git("for-each-ref", "--format=%(objectname)", "refs/remotes/origin/gh-pages")

    # Build a new index every time. Nothing in dist/, the real index or the
    # source commit's history can get into the published branch by accident.
    with TemporaryDirectory() as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(tmp) / "index"))
        rows = []
        for name, payload in web_files():
            blob = git("hash-object", "-w", "--stdin", data=payload)
            rows.append(f"100644 {blob}\t{name}\n")
        git("update-index", "--index-info", data="".join(rows).encode(), env=env)
        tree = git("write-tree", env=env)
    if parent and tree == git("rev-parse", parent + "^{tree}"):
        commit = parent
    else:
        message = "Publish simulated PulseRadar demo and showcase from " + git("rev-parse", "--short", "HEAD")
        commit = git("commit-tree", tree, *(["-p", parent] if parent else []), "-m", message)
    git("update-ref", ref, commit, previous)
    print(f"gh-pages {commit} ({len(rows)} files)")


if __name__ == "__main__":
    main()
