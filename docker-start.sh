#!/bin/bash
# Runs the API and the site side by side. If either stops, the container stops
# (and the restart policy brings both back): never half a site.
set -u

cd /app/api
uvicorn src.main:app --host 127.0.0.1 --port 8000 --no-server-header &
api=$!

# The site reads its content from the API: wait until it answers (15 s at most).
for _ in $(seq 1 75); do
    (exec 3<>/dev/tcp/127.0.0.1/8000) 2>/dev/null && break
    kill -0 "$api" 2>/dev/null || exit 1
    sleep 0.2
done

cd /app/web
node server.js &
web=$!

trap 'kill -TERM "$api" "$web" 2>/dev/null' TERM INT
wait -n "$api" "$web"
code=$?
kill -TERM "$api" "$web" 2>/dev/null
wait
exit "$code"
