#!/bin/bash
# Start markdown-explorer v2 fullstack if not running
# If running, gracefully stop and restart
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BIN="/Users/sri/.nvm/versions/node/v24.22.2/bin/node"
SCRIPT="$DIR/backend/bin/markdown-explorer.js"
PID_FILE="/tmp/markdown-explorer.pid"
LOG_FILE="/tmp/markdown-explorer.log"
ROOT="${MARKDOWN_EXPLORER_ROOT:-$PWD}"
PORT=8088

if [ -f "$PID_FILE" ]; then
  PID=$(cat "$PID_FILE")
  if kill -0 "$PID" 2>/dev/null; then
    echo "markdown-explorer is running (pid $PID). Stopping and restarting..."
    kill "$PID" 2>/dev/null
    sleep 1
  fi
fi

# Start new instance in background
"$BIN" "$SCRIPT" "$ROOT" -p "$PORT" > "$LOG_FILE" 2>&1 &
PID=$!
echo $PID > "$PID_FILE"
sleep 1
echo "markdown-explorer started (pid $PID)"
