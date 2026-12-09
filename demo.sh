#!/bin/sh
# Epiak demo in one command:
#   curl -fsSL https://epiak-project.rafalab.dev/demo.sh | sh
# Downloads the latest release's server for this machine, checks it against the release's
# SHA256SUMS, and runs `epiak demo`: the real server over a made-up homelab with months of history.
# Nothing is installed: the binary and the demo's data live in a temporary folder that is removed
# when the demo stops (Ctrl+C). Arguments go to `epiak demo`, e.g. `| sh -s -- -months 6`.
set -eu

REPO=rbferreira/epiak

case "$(uname -s)" in
Linux) ;;
*) echo "The Epiak server runs on Linux (amd64 or arm64). Elsewhere, use the container: https://github.com/$REPO#install" >&2; exit 1 ;;
esac
case "$(uname -m)" in
x86_64 | amd64) ARCH=amd64 ;;
aarch64 | arm64) ARCH=arm64 ;;
*) echo "There is no Epiak build for $(uname -m): only amd64 and arm64." >&2; exit 1 ;;
esac

if command -v curl >/dev/null 2>&1; then
	get() { curl -fsSL -o "$2" "$1"; }
elif command -v wget >/dev/null 2>&1; then
	get() { wget -qO "$2" "$1"; }
else
	echo "This needs curl or wget." >&2
	exit 1
fi

DIR=$(mktemp -d)
trap 'rm -rf "$DIR"' EXIT
trap 'exit 130' INT TERM

BASE="https://github.com/$REPO/releases/latest/download"
echo "Downloading the Epiak server for linux-$ARCH..."
get "$BASE/epiak-linux-$ARCH" "$DIR/epiak"
get "$BASE/SHA256SUMS" "$DIR/SHA256SUMS"
want=$(grep " epiak-linux-$ARCH\$" "$DIR/SHA256SUMS" | cut -d' ' -f1)
have=$(sha256sum "$DIR/epiak" | cut -d' ' -f1)
if [ -z "$want" ] || [ "$want" != "$have" ]; then
	echo "The download does not match the release's SHA256SUMS. Stopping." >&2
	exit 1
fi
chmod +x "$DIR/epiak"
"$DIR/epiak" --version

"$DIR/epiak" demo "$@"
