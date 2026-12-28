#!/bin/sh
set -eu
umask 077
# A registered Mac owner workspace has its own server and data directory.
# Never import credentials into Personal or start two writers for this workspace.
owner="$HOME/.connector-local"
registration="$owner/owner-directory"
if [ "$(uname -s)" = Darwin ] && [ -f "$registration" ] && [ "${CONNECTOR_PERSONAL_ONLY:-0}" != 1 ]; then
  fail_owner() {
    echo "Connector could not safely open the registered workspace. $1" >&2
    echo "Your data was left in place. Check the original Connector installation." >&2
    exit 1
  }
  check_owner_path() {
    [ ! -L "$1" ] && [ "$(stat -f %u "$1")" = "$(id -u)" ] &&
      [ $((0$(stat -f %Lp "$1") & 022)) -eq 0 ] || fail_owner "Check file ownership and permissions."
  }
  check_owner_path "$owner"
  check_owner_path "$registration"
  IFS= read -r location < "$registration" || fail_owner "Invalid workspace registration."
  case "$location" in "$HOME"/*) ;; *) fail_owner "Invalid application path.";; esac
  [ "$(cd "$location" && pwd -P)" = "$location" ] || fail_owner "The application moved."
  check_owner_path "$location"
  check_owner_path "$location/server.mjs"
  [ -f "$owner/profiles.json" ] && [ -d "$owner/chats" ] && [ -f "$location/public/index.html" ] ||
    fail_owner "The application or data directory is incomplete."
  url=http://127.0.0.1:4317
  owner_ready() {
    curl -q --noproxy '*' --max-time 2 -fs "$url/" | cmp -s - "$location/public/index.html"
  }
  show_owner() {
    if [ -f "$owner/launch-token" ]; then
      IFS= read -r token < "$owner/launch-token" || fail_owner "Restart Connector."
      case "$token" in *[!0-9a-f]*|'') fail_owner "Invalid local link.";; esac
      url="$url/#$token"
    fi
    echo "Existing Connector workspace. Keep this link private."
    echo "$url"
    if lsof -nP -iTCP:4317 -sTCP:ESTABLISHED >/dev/null 2>&1; then
      echo "Use the dashboard tab that is already connected."
    else
      open "$url" || echo "Open the link above in your browser."
    fi
  }
  if owner_ready; then
    show_owner
    exit 0
  fi
  if lsof -nP -iTCP:4317 -sTCP:LISTEN >/dev/null 2>&1; then
    fail_owner "Port 4317 is already in use."
  fi
  cd "$location"
  export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS:$PATH"
  export CONNECTOR_HOME="$owner" CONNECTOR_PORT=4317 CONNECTOR_SHARE=0
  command -v node >/dev/null || fail_owner "Node.js is unavailable."
  echo "Starting your local workspace. Keep this terminal open."
  (
    for attempt in 1 2 3 4 5 6 7 8 9 10; do
      if owner_ready; then show_owner; exit 0; fi
      sleep 1
    done
    echo "Dashboard startup timed out. Check the server output." >&2
  ) </dev/null &
  exec node server.mjs
fi
app="$HOME/.connector-personal-app"
runtime="$HOME/.connector-node-v24.24.0"
case "$(uname -s)-$(uname -m)" in
 Darwin-arm64) platform=darwin-arm64; digest=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14;;
 Darwin-x86_64) platform=darwin-x64; digest=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272;;
 Linux-aarch64|Linux-arm64) platform=linux-arm64; digest=b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8;;
 Linux-x86_64) platform=linux-x64; digest=dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937;;
 *) echo "Use an x64 or ARM64 Mac or glibc Linux system." >&2; exit 1;;
esac
work=$(mktemp -d "$HOME/.connector-setup.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
fetch(){ curl -fsSL --proto '=https' --retry 3 "$1" -o "$2"; }
if [ ! -x "$runtime/bin/node" ]; then
  echo "Downloading Node.js for $platform..."
  fetch "https://nodejs.org/dist/v24.24.0/node-v24.24.0-$platform.tar.gz" "$work/node.tar.gz"
  if command -v sha256sum >/dev/null; then hash=$(sha256sum "$work/node.tar.gz"); else hash=$(shasum -a 256 "$work/node.tar.gz"); fi
  [ "${hash%% *}" = "$digest" ] || { echo "Node.js checksum mismatch." >&2; exit 1; }
  tar -xzf "$work/node.tar.gz" -C "$work"
  [ ! -e "$runtime" ] || exit 1
  mv "$work/node-v24.24.0-$platform" "$runtime"
fi
echo "Downloading Connector..."
fetch "https://codeload.github.com/wakeawakee/Connector/tar.gz/refs/heads/main" "$work/app.tar.gz"
tar -xzf "$work/app.tar.gz" -C "$work"
"$runtime/bin/node" "$work/Connector-main/install.mjs"
rm -rf "$work"
trap - EXIT
exec "$runtime/bin/node" "$app/personal.mjs" --no-update --register-command
