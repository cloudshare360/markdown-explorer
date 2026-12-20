#!/bin/bash
# Gracefully stop the running markdown-explorer v2 (start.sh or nodemon dev server)
PID_FILE="/tmp/markdown-explorer.pid"
PORT=8088

stop_pid() {
  pid="$1"
  kill "$pid" 2>/dev/null
  for i in $(seq 1 20); do
    if ! kill -0 "$pid" 2>/dev/null; then return 0; fi
    sleep 0.5
  done
  kill -9 "$pid" 2>/dev/null
}

STOPPED=0

if [ -f "$PID_FILE" ]; then
  PID=$(cat "$PID_FILE")
  if kill -0 "$PID" 2>/dev/null; then
    echo "Stopping markdown-explorer (pid $PID)..."
    stop_pid "$PID"
    echo "Stopped."
    STOPPED=1
  fi
  rm -f "$PID_FILE"
fi

for pid in $(pgrep -f "backend/bin/markdown-explorer.js" 2>/dev/null); do
  echo "Stopping markdown-explorer (pid $pid)..."
  stop_pid "$pid"
  echo "Stopped."
  STOPPED=1
done

for pid in $(pgrep -f "nodemon backend/bin/markdown-explorer.js" 2>/dev/null); do
  echo "Stopping nodemon (pid $pid)..."
  stop_pid "$pid"
  echo "Stopped."
  STOPPED=1
done

for pid in $(lsof -ti:"$PORT" -sTCP:LISTEN 2>/dev/null); do
  echo "Stopping markdown-explorer on port $PORT (pid $pid)..."
  stop_pid "$pid"
  echo "Stopped."
  STOPPED=1
done

if [ "$STOPPED" = "0" ]; then
  echo "No running markdown-explorer found"
fi
