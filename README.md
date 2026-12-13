# GitHub → Folder

A Chrome extension that clones a GitHub repo into a folder on your Mac with one click: no making folders, no terminal.

On any GitHub repository page, a **⬇ Clone to folder** button appears next to the green **Code** button. Click it, check the path (pre-filled as `~/projects/<repo-name>`), and press **Clone** (or Enter). The repo is downloaded and the folder opens in Finder.

## How it works
Chrome extensions can't run programs on your computer, so a small helper script (`host/github_to_folder_host.py`) does the actual work. Chrome talks to it through its built-in *Native Messaging* feature. The helper runs:

```
git clone --depth 1 <repo> <folder>
```

`--depth 1` downloads only the latest version of the files, with no history, so it's fast. A tiny `.git` folder is kept so you can `git pull` updates later if you want.

## Setup (one time)
1. **Register the helper**
   ```bash
   cd /path/to/github_to_folder
   ./host/install.sh
   ```
2. **Load the extension**
   - Open `chrome://extensions`.
   - Turn on **Developer mode** (top right).
   - Click **Load unpacked** and choose the `extension` folder.
   - The ID shown should be `cfpkciehmegicogfpncpjleakcnmkpbd`. If it's different, run `./host/install.sh --id <the-id>`.
3. (Optional) Pin the extension, then right-click it → **Options** to change the default base folder or click **Check helper**.

If you move this project folder, re-run `./host/install.sh`.

## Usage
- **On the page:** click **⬇ Clone to folder** next to **Code**.
- **Toolbar:** click the extension icon while on a repo page (same panel).
- If the folder already exists, you'll get an **Open existing** link instead of overwriting it.
- Private repos work only if your git already has GitHub credentials (e.g. via the macOS keychain); otherwise you'll see a "not found or private" message.

## Uninstall
```bash
./host/uninstall.sh
```
Then remove the extension from `chrome://extensions`.
