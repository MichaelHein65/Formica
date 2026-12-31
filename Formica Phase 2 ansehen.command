#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if curl -fsS --max-time 2 http://127.0.0.1:48974/api/state 2>/dev/null | grep -q '"demo":true'; then
  open http://127.0.0.1:48974
  exit 0
fi
exec node demo.js --open
