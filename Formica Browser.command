#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export HOST=127.0.0.1 PORT=4173
url="http://$HOST:$PORT"
formica_ready() {
  curl -fsS --max-time 2 "$url/" 2>/dev/null | grep -q '<title>Formica'
}
if formica_ready; then
  open "$url"
  exit 0
fi
if [[ ! -d node_modules/three ]]; then
  npm ci --omit=dev
fi
if [[ -f data/pi-host ]]; then
  client_pid=$(node -e '
    const log = require("node:fs").openSync("data/client.log", "w")
    const child = require("node:child_process").spawn(process.execPath, ["server.js"],
      {detached: true, stdio: ["ignore", log, log]})
    child.unref()
    console.log(child.pid)
  ')
  for attempt in {1..30}; do
    if formica_ready; then
      open "$url"
      exit 0
    fi
    kill -0 "$client_pid" 2>/dev/null || break
    sleep 0.3
  done
  echo "Formica ist nicht erreichbar. Prüfe die Verbindung zum Pi und data/client.log."
  exit 1
fi
(
  for attempt in {1..40}; do
    if formica_ready; then
      open "$url"
      break
    fi
    sleep 0.25
  done
) &
exec node server.js
