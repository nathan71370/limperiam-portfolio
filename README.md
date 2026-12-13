<div align="center">

<img src="web/src/app/apple-icon.png" width="96" alt="" />

# Limperiam

**A freelance developer's portfolio, with its own small back office.**

The site behind [limperiam.com](https://limperiam.com): one page in French and English, a page per project, a contact form, and an admin to edit it all without touching the code.

[![Docker images](https://github.com/nathan71370/limperiam-portfolio/actions/workflows/build-and-push.yml/badge.svg)](https://github.com/nathan71370/limperiam-portfolio/actions/workflows/build-and-push.yml)

<a href="https://buymeacoffee.com/AzRoDoRzA"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="40"></a>

</div>

![The home page: a large two-tone headline, the yellow "Available" tag and the language and light/dark buttons](docs/screenshots/home-light.png)

## What it does

- **One public page**: approach, selected work, stack, contact and legal notice, plus one page per project written in Markdown.
- **French and English**: the browser's language decides on the first visit, the round button in the header switches, and the choice is kept in a cookie so the server renders the right language straight away.
- **Light and dark**: follows the device until a choice is made, set before first paint so the page never flashes the wrong colour.
- **Contact form**: messages are stored by the API and read from the admin, and can be announced to a webhook as they arrive. A hidden field, a minimum fill time and a per-address rate limit keep bots out, with no third-party captcha.
- **Admin**: projects, experiences, skills and messages, with image upload and French and English fields side by side. Sign-in is a single admin account, kept in an `HttpOnly` cookie.
- **Nothing exposed but the site**: the API lives on an internal Docker network; the Next.js server is the only thing that talks to it.
- **One look**: the interface is built on [Inkrr](https://github.com/nathan71370/inkrr), a small design system: neutral black and white, two typefaces, and a single coloured element (here, the availability tag).

![The list of selected work: one block per project with client, dates, technologies and key figures](docs/screenshots/work-light.png)

| Dark | Phone |
| --- | --- |
| ![The home page in dark](docs/screenshots/home-dark.png) | <img src="docs/screenshots/home-phone.png" width="260" alt="The home page on a phone" /> |

## Install

All you need is Docker. Two images are prebuilt on every push to `main`: `ghcr.io/nathan71370/limperiam-portfolio-web` (the site) and `ghcr.io/nathan71370/limperiam-portfolio-api` (the API).

To try it from a clone, building both images locally:

```sh
docker compose up -d --build

# First time only: create the tables, the admin account, then the sample content
docker compose exec -u app api alembic upgrade head
docker compose exec -u app api python -m src.seed
docker compose exec -u app -e ADMIN_EMAIL=admin@example.com -e ADMIN_PASSWORD=changeme \
  api uv run --with httpx python scripts/seed_portfolio.py
```

The site is on <http://localhost:3000>, the admin on <http://localhost:3000/admin/login> (`admin@example.com` / `changeme` unless you set `ADMIN_EMAIL` and `ADMIN_PASSWORD`).

For a real deployment, `docker-compose.prod.yml` pulls the two prebuilt images instead of building them, and [DEPLOY.md](DEPLOY.md) walks through the whole setup. It expects an external Docker network named `traefik`; remove that network and the labels if you use another reverse proxy.

## Configuration

Set in `.env` next to the compose file (see `.env.example` and `.env.production.example`).

| Variable | Used by | What it does |
| --- | --- | --- |
| `JWT_SECRET` | api | Signs the admin session. At least 32 random characters (`openssl rand -hex 32`). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | api | The admin account created by `python -m src.seed`. |
| `DEBUG` | api | `true` for local use. With `false`, the API refuses to start on a placeholder `JWT_SECRET`, and the seed refuses a placeholder password. |
| `DATABASE_URL` | api | SQLite file, `sqlite:////data/sqlite.db` by default (the `./data` volume). |
| `UPLOAD_DIR` | api | Where project images are stored, `/data/uploads` by default. |
| `API_URL` | web | Address of the API on the internal network, `http://api:8000` by default. |
| `COOKIE_SECURE` | web | `true` to always flag the session cookie `Secure` (set in the production compose file). |
| `NEXT_PUBLIC_CALCOM_LINK` | web | Optional Cal.com link (for example `your-name/30min`): adds a "Book a slot" button to the contact section. Read at build time. |
| `CONTACT_WEBHOOK_URL`, `CONTACT_WEBHOOK_TOKEN` | web | Optional. Each new contact message is POSTed to this URL as JSON (`name`, `email`, `subject`, `message`), with `Authorization: Bearer <token>` when the token is set: enough for an n8n webhook that forwards it to Telegram or by e-mail. |
| `WEB_PORT` | production compose | Port bound on `127.0.0.1`, `3000` by default. |

## Development

```
api/   FastAPI, SQLAlchemy, Alembic, SQLite (Python 3.15, managed with uv)
web/   Next.js 16 (App Router), TypeScript, Inkrr for the look, Tailwind for the admin screens
```

```sh
cd api && uv run pytest          # API tests
cd web && npm test               # unit tests (Vitest)
cd web && npm run lint
```

To work on the interface with hot reload, start the API alone with its port published (`docker compose run --rm -p 8000:8000 api`), then run `API_URL=http://localhost:8000 npm run dev` in `web/`. `npm run gen:api` regenerates the TypeScript types from the API's OpenAPI schema.

The public texts live in `web/src/content/i18n.ts`; projects, experiences and skills come from the database.

## Support

Limperiam is free and stays that way. If it is useful to you, you can buy me a coffee.

<a href="https://buymeacoffee.com/AzRoDoRzA"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="48"></a>
