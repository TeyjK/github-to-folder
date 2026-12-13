#!/bin/bash
# One-time setup: registers the native helper with Chrome (macOS).
# Usage: ./host/install.sh [--id <extension-id>]
set -euo pipefail

HOST_NAME="com.github_to_folder.helper"
DEFAULT_ID="cfpkciehmegicogfpncpjleakcnmkpbd"   # fixed by the "key" in extension/manifest.json

EXT_ID="$DEFAULT_ID"
if [[ "${1:-}" == "--id" && -n "${2:-}" ]]; then EXT_ID="$2"; fi

HOST_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PY="$(command -v python3 || true)"
if [[ -z "$PY" ]]; then
  echo "python3 not found. Install it (e.g. 'xcode-select --install' or Homebrew) and re-run." >&2
  exit 1
fi
if ! command -v git >/dev/null; then
  echo "Warning: git not found on PATH. Install it before cloning." >&2
fi

WRAPPER="$HOST_DIR/run_host.sh"
cat > "$WRAPPER" <<EOF
#!/bin/bash
exec "$PY" "$HOST_DIR/github_to_folder_host.py" "\$@"
EOF
chmod +x "$WRAPPER" "$HOST_DIR/github_to_folder_host.py"

write_manifest() {
  local dir="$1"
  mkdir -p "$dir"
  cat > "$dir/$HOST_NAME.json" <<EOF
{
  "name": "$HOST_NAME",
  "description": "GitHub to Folder clone helper",
  "path": "$WRAPPER",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$EXT_ID/"]
}
EOF
  echo "Registered helper in: $dir"
}

APP_SUPPORT="$HOME/Library/Application Support"
write_manifest "$APP_SUPPORT/Google/Chrome/NativeMessagingHosts"
# Also register for other Chromium browsers if they're installed.
for b in "Google/Chrome Beta" "Google/Chrome Canary" "Chromium" "BraveSoftware/Brave-Browser" "Microsoft Edge" "Arc/User Data"; do
  [[ -d "$APP_SUPPORT/$b" ]] && write_manifest "$APP_SUPPORT/$b/NativeMessagingHosts"
done

echo
echo "Done. Extension ID: $EXT_ID"
echo "Next: load the 'extension' folder in chrome://extensions (Developer mode → Load unpacked)."
