# syntax=docker/dockerfile:1.7
# One image for the whole site: the Next.js server (the only thing published)
# and the FastAPI it talks to, which listens on 127.0.0.1 inside the container.

FROM node:26-trixie-slim AS node

FROM node AS web-deps
WORKDIR /app
COPY web/package.json web/package-lock.json ./
RUN npm ci

FROM node AS web-build
WORKDIR /app
COPY --from=web-deps /app/node_modules ./node_modules
COPY web ./
ENV NEXT_TELEMETRY_DISABLED=1 \
    # Read at build time by the /uploads rewrite of next.config.ts
    API_URL=http://127.0.0.1:8000
RUN npm run build

FROM python:3.15-slim-trixie AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    # Run from the virtualenv built below; never re-sync it at run time
    # (`uv run ...` then neither downloads nor installs anything).
    PATH="/app/api/.venv/bin:$PATH" \
    UV_NO_SYNC=1 \
    UV_CACHE_DIR=/tmp/uv-cache \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    API_URL=http://127.0.0.1:8000

COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /usr/local/bin/uv
COPY --from=node /usr/local/bin/node /usr/local/bin/node
# Shared libraries the Node binary needs and the Python image lacks.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libatomic1 libstdc++6 \
    && rm -rf /var/lib/apt/lists/* \
    && node --version

# The API. Commands such as `alembic upgrade head` run from here.
WORKDIR /app/api
COPY api/pyproject.toml api/uv.lock ./
RUN uv sync --frozen --no-dev --no-cache
COPY api/src ./src
COPY api/alembic.ini ./
COPY api/alembic ./alembic
COPY api/scripts ./scripts

# The site (Next.js standalone output).
COPY --from=web-build /app/public /app/web/public
COPY --from=web-build /app/.next/standalone /app/web
COPY --from=web-build /app/.next/static /app/web/.next/static

COPY docker-entrypoint.sh docker-start.sh /usr/local/bin/

# Unprivileged user both servers run as. The data dir is overridden by a volume
# in compose; the entrypoint hands it over to this user at start.
RUN groupadd --system --gid 10001 app \
    && useradd --system --uid 10001 --gid app --home-dir /app --no-create-home app \
    && mkdir -p /data/uploads /app/web/.next/cache \
    && chown -R app:app /data /app/web/.next \
    && chmod 755 /usr/local/bin/docker-entrypoint.sh /usr/local/bin/docker-start.sh

EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["docker-start.sh"]
