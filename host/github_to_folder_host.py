"""Native messaging host for the "GitHub → Folder" Chrome extension.

Chrome launches this once per request. It reads one message (4-byte
little-endian length + UTF-8 JSON) from stdin, does the work, and writes one
response in the same framing to stdout.

Requests:
  {"action": "clone",  "url": "https://github.com/owner/repo", "dest": "~/projects/repo"}
  {"action": "reveal", "dest": "~/projects/repo"}
  {"action": "ping"}
"""

import json
import os
import re
import shutil
import struct
import subprocess
import sys

REPO_URL_RE = re.compile(r"^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+?(\.git)?$")
GIT_FALLBACKS = ["/opt/homebrew/bin/git", "/usr/local/bin/git", "/usr/bin/git"]
CLONE_TIMEOUT_S = 600


def read_message():
    raw_len = sys.stdin.buffer.read(4)
    if len(raw_len) < 4:
        return None
    (length,) = struct.unpack("<I", raw_len)
    return json.loads(sys.stdin.buffer.read(length).decode("utf-8"))


def send_message(obj):
    data = json.dumps(obj).encode("utf-8")
    sys.stdout.buffer.write(struct.pack("<I", len(data)))
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()


def find_git():
    found = shutil.which("git")
    if found:
        return found
    for path in GIT_FALLBACKS:
        if os.access(path, os.X_OK):
            return path
    return None


def resolve_dest(dest):
    if not isinstance(dest, str) or not dest.strip():
        raise ValueError("Destination path is empty.")
    return os.path.abspath(os.path.expanduser(dest.strip()))


def reveal(path):
    subprocess.run(["open", path], check=False)


def handle_clone(msg):
    url = (msg.get("url") or "").strip()
    if not REPO_URL_RE.match(url):
        return {"ok": False, "error": f"Not a GitHub repository URL: {url}"}

    try:
        dest = resolve_dest(msg.get("dest"))
    except ValueError as e:
        return {"ok": False, "error": str(e)}

    if os.path.exists(dest):
        if not os.path.isdir(dest) or os.listdir(dest):
            return {"ok": False, "exists": True, "path": dest,
                    "error": f"Folder already exists: {dest}"}

    git = find_git()
    if not git:
        return {"ok": False, "error": "git was not found. Install it with `xcode-select --install` or Homebrew."}

    existed_before = os.path.exists(dest)
    os.makedirs(os.path.dirname(dest), exist_ok=True)

    env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
    cmd = [git, "clone", "--depth", "1", "--recurse-submodules", "--shallow-submodules", url, dest]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, env=env, timeout=CLONE_TIMEOUT_S)
    except subprocess.TimeoutExpired:
        cleanup(dest, existed_before)
        return {"ok": False, "error": "Clone timed out after 10 minutes."}

    if result.returncode != 0:
        cleanup(dest, existed_before)
        err = (result.stderr or "").strip().splitlines()
        detail = err[-1] if err else f"git exited with code {result.returncode}"
        if "could not read Username" in (result.stderr or ""):
            detail = "Repository not found, or it is private (no credentials available)."
        return {"ok": False, "error": detail}

    if msg.get("reveal", True):
        reveal(dest)
    return {"ok": True, "path": dest}


def cleanup(dest, existed_before):
    if os.path.isdir(dest):
        if existed_before:
            for name in os.listdir(dest):
                p = os.path.join(dest, name)
                shutil.rmtree(p, ignore_errors=True) if os.path.isdir(p) else os.remove(p)
        else:
            shutil.rmtree(dest, ignore_errors=True)


def handle_reveal(msg):
    try:
        dest = resolve_dest(msg.get("dest"))
    except ValueError as e:
        return {"ok": False, "error": str(e)}
    if not os.path.exists(dest):
        return {"ok": False, "error": f"Folder does not exist: {dest}"}
    reveal(dest)
    return {"ok": True, "path": dest}


def main():
    try:
        msg = read_message()
        if msg is None:
            return
        action = msg.get("action")
        if action == "clone":
            resp = handle_clone(msg)
        elif action == "reveal":
            resp = handle_reveal(msg)
        elif action == "ping":
            resp = {"ok": True, "git": find_git()}
        else:
            resp = {"ok": False, "error": f"Unknown action: {action}"}
    except Exception as e:  # never leave Chrome without a reply
        resp = {"ok": False, "error": f"Helper error: {e}"}
    send_message(resp)


if __name__ == "__main__":
    main()
