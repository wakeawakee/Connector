#!/bin/sh
set -eu
umask 077
app="$HOME/.connector-personal-app"
runtime="$HOME/.connector-node-v24.24.0"
if [ -e "$app" ]; then
  if [ -x "$runtime/bin/node" ]; then exec "$runtime/bin/node" "$app/personal.mjs"; fi
  if command -v node >/dev/null; then exec node "$app/personal.mjs"; fi
  echo "Existing installation found without its runtime. No files were replaced." >&2
  exit 1
fi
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
exec "$runtime/bin/node" "$app/personal.mjs"
