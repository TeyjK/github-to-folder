#!/bin/bash
# Removes the native helper registration from Chrome (and other Chromium browsers).
set -euo pipefail
HOST_NAME="com.github_to_folder.helper"
APP_SUPPORT="$HOME/Library/Application Support"
for b in "Google/Chrome" "Google/Chrome Beta" "Google/Chrome Canary" "Chromium" "BraveSoftware/Brave-Browser" "Microsoft Edge" "Arc/User Data"; do
  f="$APP_SUPPORT/$b/NativeMessagingHosts/$HOST_NAME.json"
  [[ -f "$f" ]] && rm "$f" && echo "Removed $f"
done
rm -f "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/run_host.sh"
echo "Uninstalled."
