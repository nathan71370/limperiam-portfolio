#!/bin/sh
# Start as root only long enough to make the data volume writable by the
# unprivileged user, then drop to that user for good.
set -e

DATA_DIR="${DATA_DIR:-/data}"

if [ "$(id -u)" = "0" ]; then
    mkdir -p "$DATA_DIR/uploads"
    # Only touch what is not already owned by the app user (cheap on restarts).
    find "$DATA_DIR" ! -user app -exec chown app:app {} +
    exec setpriv --reuid=app --regid=app --init-groups "$@"
fi

exec "$@"
