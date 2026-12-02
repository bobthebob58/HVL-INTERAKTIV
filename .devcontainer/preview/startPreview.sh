#!/usr/bin/env bash
# Starts the frontend preview (tools/web-preview, NFR-008, D-184) each time the codespace is opened, unless it is
# already starting or running: a second browser tab on the same codespace attaches again and must not start a
# second copy.
# The preview runs in this terminal; Ctrl+C stops it, and `npm run preview:web` starts it again.
set -euo pipefail
cd "$(dirname "$0")/../.."

port="${PREVIEW_PORT:-3000}"
# WHY: the preview listens only after Next.js is ready, tens of seconds after it starts; the lock, held for as long as
# the preview runs, tells a second attach in that time that one is already starting.
exec 9>"${TMPDIR:-/tmp}/hvl-interaktiv-preview.lock"
if ! flock -n 9 || curl -s -o /dev/null --max-time 2 "http://127.0.0.1:${port}/__preview"; then
  echo "The preview is already starting or running. Open the Ports tab and the address of port ${port}."
  exit 0
fi

echo 'Starting the preview. The first page takes about a minute to appear while the web app is compiled.'
exec npm run preview:web
