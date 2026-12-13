# Deployment — limperiam portfolio

End-to-end runbook to deploy this project to the home server with auto-redeploy on push to `main`.

## Architecture

```
GitHub push (main)
  ↓
GitHub Actions builds the image (site + API in one)
  ↓
Pushes to ghcr.io/nathan71370/limperiam-portfolio:latest
  ↓
The server redeploys the stack (Watchtower, Komodo, or a manual pull — see below)
  ↓
docker pull :latest + recreate the container
  ↓
Cloudflared tunnel → 127.0.0.1:3000 → site → API (inside the same container) → sqlite.db
```

> **Order matters.** The workflow only builds and pushes the image; it does not trigger the deploy. Whatever redeploys the stack must run *after* the build has finished (3-5 min), otherwise it pulls the previous `:latest` image. If your deploy tool reacts to the git push itself, make it watch the image tags instead, or redeploy once more when the workflow is green.

---

## Part 1 — One-time GitHub setup (do this once on your dev machine)

### 1.1 Create the GitHub repo

From the project root:

```bash
cd /Users/nathanmercier/Documents/Project/FrontEnd/limperiam-portfolio

# Create the repo on GitHub and push current code
gh repo create limperiam-portfolio --private --source=. --remote=origin --push
```

Choose `--private` (recommended — the source has admin code) or `--public`. Either way the GHCR image itself will be public (cheaper, simpler — it contains no secrets at build time).

### 1.2 Make the GHCR package public after first build

The first push to `main` triggers the workflow and creates one package on GHCR. By default, a package inherits the repo visibility. To let the server pull without auth, make it public:

```bash
# Wait for the first build to finish (https://github.com/nathan71370/limperiam-portfolio/actions)
# Then make the package public:
gh api -X PATCH /user/packages/container/limperiam-portfolio/visibility -f visibility=public
```

(Or via the GitHub UI: Profile → Packages → click the package → Package settings → Change visibility → Public.)

### 1.3 (Optional) Add NEXT_PUBLIC_CALCOM_LINK as a repo secret

`NEXT_PUBLIC_*` vars are embedded at Next.js BUILD time, not runtime. If you want the Cal.com button to show up in the production image, add it as a GitHub Actions secret AND update `.github/workflows/build-and-push.yml` to pass it as a build arg. For now, the easier path is to leave it empty — you can add it later.

---

## Part 2 — One-time home server setup

SSH into your home server, then:

### 2.1 Create the deploy directory + grab the 2 config files

You don't need to clone the repo on the server — the Docker image already contains all the source code (migrations, seed scripts, everything). You only need two files: `docker-compose.prod.yml` (references the GHCR image) and `.env` (your secrets).

```bash
mkdir -p ~/limperiam-portfolio && cd ~/limperiam-portfolio

# Download the compose file and the env template directly from GitHub
curl -fLO https://raw.githubusercontent.com/nathan71370/limperiam-portfolio/main/docker-compose.prod.yml
curl -fLO https://raw.githubusercontent.com/nathan71370/limperiam-portfolio/main/.env.production.example
mv .env.production.example .env
```

(If the repo is **private**, replace `curl -fLO` with `gh api repos/nathan71370/limperiam-portfolio/contents/docker-compose.prod.yml --jq .content | base64 -d > docker-compose.prod.yml` — needs `gh` authenticated on the server.)

### 2.2 Set the secrets

```bash
nano .env
# Set JWT_SECRET (generate with: openssl rand -hex 32)
# Set ADMIN_EMAIL (your real email — used to log into /admin)
# Set ADMIN_PASSWORD (a long password, 12 characters minimum)
```

The stack refuses to start without these three values, and the API refuses to start if `JWT_SECRET` is shorter than 32 characters or is one of the placeholder values from this repository.

### 2.2b What the container is allowed to do

- The container starts as root only to hand `./data` (SQLite database + uploads) over to its unprivileged user (uid/gid 10001), then drops to that user for good: the site and the API both run as it. On the host, `./data` therefore ends up owned by uid 10001. All capabilities are dropped except the few this hand-over needs.
- The filesystem is read-only; the Next.js cache lives in memory (`tmpfs`) and is rebuilt after a restart.
- Only the site listens on the network (port 3000). The API listens on `127.0.0.1` inside the container, so nothing but the site can reach it.
- If either of the two servers stops, the container stops and Docker restarts it: the site never runs without its API.

### 2.3 First boot

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

The site and its API start. Now apply migrations + seed the admin user + the 5 portfolio projects:

```bash
docker compose -f docker-compose.prod.yml exec -u app site alembic upgrade head
docker compose -f docker-compose.prod.yml exec -u app site python -m src.seed
# One-off content seed. It needs httpx, which is not part of the production
# image: uv fetches it for this single run.
docker compose -f docker-compose.prod.yml exec -u app site uv run --with httpx python scripts/seed_portfolio.py
```

Always pass `-u app`: the API server runs as the unprivileged `app` user (uid 10001), and files created by a root `exec` in `./data` would not be writable by it until the next container start.

### 2.4 Verify

```bash
curl -s http://127.0.0.1:3000 | head -c 200
# Should return HTML — the Next.js homepage.

docker compose -f docker-compose.prod.yml logs --tail 40 site
```

---

## Part 3 — Cloudflared tunnel

Your tunnel currently points to the static Caddy HTML. Repoint it to the site container.

### 3.1 Find your current tunnel config

```bash
# Typical locations:
ls ~/.cloudflared/
# OR
sudo systemctl cat cloudflared
```

The config file (usually `~/.cloudflared/config.yml`) has an `ingress` section. Replace the existing service URL (probably `:8080` for Caddy) with `127.0.0.1:3000`:

```yaml
ingress:
  - hostname: limperiam.com   # or whatever domain you use
    service: http://127.0.0.1:3000
  - service: http_status:404
```

### 3.2 Restart cloudflared

```bash
sudo systemctl restart cloudflared
# or, if you run it via runtipi / docker: restart its container
```

### 3.3 Hit your public URL

```bash
curl -I https://limperiam.com   # or your domain
# Expect: HTTP/2 200
```

### 3.4 Stop the old Caddy container

Now that the tunnel points elsewhere, the old static-HTML Caddy can be shut down at your leisure:

```bash
docker stop <old-caddy-container>
docker rm <old-caddy-container>
```

---

## Part 4 — Day-to-day workflow

### Push code → auto-deploy

```bash
# On your dev machine:
git add ...
git commit -m "feat: new stuff"
git push origin main
```

GitHub Actions runs (~3-5 min). When it finishes, Watchtower picks up the new image within 5 min (the polling interval). No SSH needed.

### Watch a deploy in real-time

```bash
# On the home server:
docker compose -f docker-compose.prod.yml logs -f watchtower
# When Watchtower pulls a new image you'll see:
#   "Found new ghcr.io/nathan71370/limperiam-portfolio:latest image (...)"
#   "Stopping /limperiam-portfolio-site-1 ..."
#   "Started /limperiam-portfolio-site-1"
```

### Roll back to a previous version

Every Actions build also tags with the short git SHA. To pin a specific version:

```bash
# On the server, edit docker-compose.prod.yml:
# Change `:latest` to `:sha-abc1234` (the SHA you want)
docker compose -f docker-compose.prod.yml up -d
```

Watchtower won't override an SHA-pinned image (it only watches `:latest`).

### Database backups

SQLite is a single file. Add a cron on the home server:

```bash
# As your user (or root):
crontab -e
# Add:
0 3 * * * cp /home/$USER/limperiam-portfolio/data/sqlite.db /home/$USER/backups/limperiam-$(date +\%F).db && find /home/$USER/backups -name 'limperiam-*.db' -mtime +30 -delete
```

This runs at 3am daily, keeps 30 days of backups.

### Manual update (skip Watchtower)

```bash
# On the server:
cd ~/limperiam-portfolio
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

### Updating `docker-compose.prod.yml` itself

If you change the compose file on the dev side (new service, new env var, etc.), you need to re-fetch it on the server — there's no automatic sync since the server has no git clone:

```bash
cd ~/limperiam-portfolio
curl -fLO https://raw.githubusercontent.com/nathan71370/limperiam-portfolio/main/docker-compose.prod.yml
docker compose -f docker-compose.prod.yml up -d
```

Or wrap it in a one-liner `update-compose.sh` for convenience.

### Apply new DB migrations (after a code change adding a column)

Migrations are baked into the image. Each redeploy, run:

```bash
docker compose -f docker-compose.prod.yml exec -u app site alembic upgrade head
```

You can also wire this into a startup script — for now the manual step is safer (catches breaking migrations).

---

### Coming from the two-image setup

Until December 2026 the site was two images (`limperiam-portfolio-web` and `limperiam-portfolio-api`) and two services. To move to the single image: fetch the new `docker-compose.prod.yml`, then

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --remove-orphans
```

`./data` and `.env` are used as they are; `--remove-orphans` removes the two old containers.

---

## Part 5 — Troubleshooting

### Watchtower didn't pick up a new image

- Check the package visibility (must be Public for unauthenticated pulls)
- Check Watchtower logs: `docker compose -f docker-compose.prod.yml logs watchtower`
- The polling interval is 5 min — you might just be impatient

### Auth: "I can log into /admin but get kicked back on every click"

This was a bug — fixed in commit `2ccfac5`. If you see it again, check the cookie:
- Visit /admin/login, log in
- Open DevTools → Application → Cookies → check `access_token` is set
- If it's NOT set: the `Set-Cookie` response from the Server Action included `Secure` but the browser sees HTTP (not HTTPS). Cloudflared should set `x-forwarded-proto: https` — verify in API logs.

### "I changed a NEXT_PUBLIC_* var but the site still shows the old value"

Those are embedded at build time. You need to trigger a rebuild via GitHub Actions (push or `gh workflow run build-and-push.yml`), then wait for Watchtower.

### Disk space

```bash
docker system df
docker image prune -a   # remove dangling old image versions
```

Watchtower's `--cleanup` flag already does this for replaced images, so this should rarely be needed.
