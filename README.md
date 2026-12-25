# Realtime Event Listener

A full-stack app for publishing events and watching them move through a queue in real time. Users sign in, publish events (with an optional JSON payload), and every connected dashboard sees each event arrive the moment it is published. The event then flips from **Pending** to **Processed** when a background queue worker handles it.

The project shows a complete Laravel realtime pipeline: a JWT-secured REST API, queued listeners, and WebSocket broadcasting with Laravel Reverb, consumed by a React dashboard through Laravel Echo.

![Dashboard with live stats, the publish form and the live event feed](docs/screenshots/dashboard.png)

*The dashboard: live stat cards, the publish form with quick events, and the live feed. The two newest events are still waiting for the queue worker.*

## Features

- **Authentication**: register, log in and log out with JWT. Tokens refresh automatically, and inactive accounts are blocked.
- **Publish events** with a name, a type (`info`, `success`, `warning`, `error`) and an optional JSON payload. You can also use one-click presets or send a burst of 5.
- **Live feed** over WebSockets. New events slide in, and their status updates live from Pending to Processed.
- **Filter and search** by type, event name or user name. Expand any event to see its payload and processing time.
- **Pause and resume** the stream. Events that arrive while paused are held until you resume.
- **Live stats**: total, today, pending and processed counts, plus a breakdown by type.
- **Multiple users**: events from other users arrive with a pop-up notification. A connection badge shows whether the socket is Live, Connecting or Offline.

## How it works

```mermaid
flowchart LR
    UI[React dashboard] -- "POST /api/events (JWT)" --> API[Laravel API]
    API -- "saves as pending" --> DB[(MySQL)]
    API -- "EventPublished" --> RV[Reverb WebSocket server]
    API -- "queues ProcessPublishedEvent" --> Q[Queue worker]
    Q -- "marks processed" --> DB
    Q -- "EventProcessed" --> RV
    RV -- "private-events channel" --> UI
```

1. The dashboard publishes an event through the API, which saves it with status `pending`.
2. `EventPublished` is broadcast immediately on the private `events` channel, so every dashboard shows it right away.
3. The queued `ProcessPublishedEvent` listener runs on the queue worker. It marks the event `processed` and broadcasts `EventProcessed`.
4. Dashboards update the event's status live. Private channel access is authorized with the same JWT at `/api/broadcasting/auth`.

## Technology stack

| Layer | Technology |
|---|---|
| Backend framework | Laravel 12 on PHP 8.4 (PHP-FPM) |
| Authentication | JWT with `tymon/jwt-auth` 2.x |
| Realtime | Laravel Reverb (WebSocket server), Laravel broadcasting |
| Background jobs | Laravel queues (database driver) |
| Database | MySQL 8.0 |
| Web server | Nginx |
| Frontend | React 19 with Vite 8 |
| Styling | Tailwind CSS 4, Lucide icons |
| Frontend libraries | React Router 7, Axios, Laravel Echo 2 with pusher-js |
| Tooling | Docker Compose, PHPUnit, Laravel Pint, Oxlint, Adminer |

## Services and ports

`docker compose up` starts these containers:

| Service | Container | URL on your machine | Purpose |
|---|---|---|---|
| `frontend` | `realtime_frontend` | http://localhost:5173 | React dashboard (Vite dev server) |
| `nginx` | `realtime_nginx` | http://localhost:8001 | Laravel API, for example http://localhost:8001/api |
| `app` | `realtime_app` | (internal) | PHP-FPM running Laravel |
| `queue` | `realtime_queue` | (internal) | `php artisan queue:work` |
| `reverb` | `realtime_reverb` | ws://localhost:8082 | WebSocket server |
| `mysql` | `realtime_mysql` | `127.0.0.1:3307` | MySQL database |
| `adminer` | `realtime_adminer` | http://localhost:8081 | Database admin UI |

Inside the Docker network, services reach each other by name (`mysql:3306`, `reverb:8080`).

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine with the Compose plugin)
- Git
- Ports **5173, 8001, 8081, 8082 and 3307** free on your machine. See [Troubleshooting](#troubleshooting) if one is taken.

You don't need PHP, Composer or Node installed locally. Everything runs in containers.

## Getting started (first time)

### 1. Clone the repository

```bash
git clone https://github.com/aayat-aslam/realtime-event-listener.git
cd realtime-event-listener
```

### 2. Create the environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 3. Set the Reverb credentials

Reverb needs an app ID, key and secret. They can be any random strings for local development. Generate some:

```bash
openssl rand -hex 4    # use for REVERB_APP_ID
openssl rand -hex 10   # use for REVERB_APP_KEY
openssl rand -hex 16   # use for REVERB_APP_SECRET
```

Then set them in **`backend/.env`**:

```dotenv
REVERB_APP_ID=your-app-id
REVERB_APP_KEY=your-app-key
REVERB_APP_SECRET=your-app-secret
```

In **`frontend/.env`**, set the **same key**:

```dotenv
VITE_REVERB_APP_KEY=your-app-key
```

> The two keys must match, or the dashboard shows **Offline**. Do this before starting the containers: Reverb and Vite only read these values at startup.

### 4. Build and start the containers

```bash
docker compose up -d --build
```

The first build takes a few minutes. It installs Composer and npm dependencies inside the images. Check that everything is running:

```bash
docker compose ps
```

### 5. Generate the app and JWT keys, then run migrations

```bash
docker compose exec app php artisan key:generate
docker compose exec app php artisan jwt:secret --force
docker compose exec app php artisan migrate
docker compose restart queue reverb
```

The restart makes the long-running queue worker and Reverb server pick up the new keys.

### 6. Open the app

1. Go to http://localhost:5173 and **register** an account.
2. On the dashboard, the badge in the header should say **Live**.
3. Publish an event or click a quick event. It appears as **Pending**, then turns **Processed** a few seconds later.
4. Open http://localhost:5173/dashboard in a second tab, or log in as another user, to see events arrive live.

## Updating after `git pull`

When you pull new changes, run the steps that match what changed. Running all of them is safe.

```bash
git pull

# Rebuild images if a Dockerfile or docker-compose.yml changed
docker compose up -d --build

# Backend dependencies changed (composer.json / composer.lock)
docker compose exec app composer install

# Frontend dependencies changed (package.json / package-lock.json)
docker compose exec frontend npm install

# New database migrations
docker compose exec app php artisan migrate

# Clear cached config and reload long-running processes
docker compose exec app php artisan config:clear
docker compose exec app php artisan queue:restart
docker compose restart reverb nginx
```

Also compare `backend/.env.example` and `frontend/.env.example` with your own `.env` files, and copy across any new keys.

> **Why `composer install` / `npm install` inside the containers?** `vendor/` and `node_modules/` live in Docker volumes (`backend_vendor`, `frontend_node_modules`). Rebuilding the image does **not** update an existing volume, so new packages must be installed inside the running container.

## Everyday commands

Always run `artisan`, `composer` and `npm` **inside the containers**, not on your machine:

```bash
# Artisan
docker compose exec app php artisan <command>

# Backend tests
docker compose exec app php artisan test

# Backend code style
docker compose exec app ./vendor/bin/pint

# Frontend lint and production build
docker compose exec frontend npm run lint
docker compose exec frontend npm run build

# Follow logs
docker compose logs -f app queue reverb

# Stop everything (data is kept in volumes)
docker compose down
```

Tip: add an alias to your shell profile:

```bash
alias art="docker compose exec app php artisan"
```

### Database access

- **Adminer**: http://localhost:8081. Server `mysql`, user `app_user`, password `app_secret`, database `realtime_event_listener`.
- **Desktop client** (TablePlus, DBeaver and similar): host `127.0.0.1`, port `3307`, with the same credentials.

These credentials are for local development only. They are set in `docker-compose.yml`.

## API reference

Base URL: `http://localhost:8001/api`. Protected routes need an `Authorization: Bearer <token>` header.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Create an account and return a JWT (5 requests per minute) |
| POST | `/auth/login` | No | Log in and return a JWT (5 requests per minute) |
| POST | `/auth/refresh` | Token (may be expired) | Exchange a token for a new one within the refresh window |
| POST | `/auth/logout` | Yes | Invalidate the current token |
| GET | `/auth/me` | Yes | The authenticated user |
| GET | `/events` | Yes | Latest events, newest first. Query parameters: `type`, `search`, `limit` (max 100) |
| GET | `/events/stats` | Yes | Totals by status and by type, and today's count |
| POST | `/events` | Yes | Publish an event: `{ "name": "...", "type": "info", "payload": { } }` |
| POST | `/broadcasting/auth` | Yes | Authorizes subscriptions to private WebSocket channels (used by Echo) |

**Broadcasts** on the private channel `events`:

| Event | When |
|---|---|
| `event.published` | Right after an event is created (status `pending`) |
| `event.processed` | After the queue worker processes it (status `processed`) |

## Project structure

```text
realtime-event-listener/
├── docker-compose.yml          # All services
├── docker/nginx/default.conf   # Nginx config for the API
├── backend/                    # Laravel 12 API
│   ├── app/
│   │   ├── Events/             # EventPublished, EventProcessed (broadcast)
│   │   ├── Listeners/          # ProcessPublishedEvent (queued)
│   │   ├── Http/Controllers/Api/  # AuthController, EventController
│   │   ├── Http/Middleware/    # EnsureUserIsActive
│   │   ├── Http/Requests/      # Validation
│   │   ├── Http/Resources/     # JSON response shapes
│   │   └── Models/             # User, EventLog
│   ├── database/migrations/
│   ├── routes/                 # api.php, channels.php
│   └── tests/Feature/          # AuthTest, EventTest
└── frontend/                   # React 19 + Vite
    └── src/
        ├── components/         # Route guards, dashboard components
        ├── context/            # AuthContext
        ├── hooks/              # useEventListener, useNow
        ├── pages/              # Login, Register, Dashboard
        └── services/           # api (axios + JWT refresh), echo, auth, events
```

## Troubleshooting

**`getaddrinfo for mysql failed` when running artisan**
You ran `php artisan` on your machine. The host name `mysql` only exists inside Docker. Run it in the container instead: `docker compose exec app php artisan ...`.

**A port is already in use, or `nginx` or `reverb` is stuck in "Created"**
Another project is using one of the ports. Stop it, or change the left-hand port in `docker-compose.yml` (for example `"8001:80"` → `"8003:80"`). If you change the API or Reverb port, update `VITE_API_URL` / `VITE_REVERB_PORT` in `frontend/.env` and restart the frontend container.

**502 Bad Gateway from `localhost:8001`**
Nginx still points at an old `app` container after it was recreated. Run `docker compose restart nginx`.

**`Class "Tymon\JWTAuth\..." not found`, or another missing class after pulling**
The `vendor` volume is out of date. Run `docker compose exec app composer install`, then `docker compose restart queue reverb`.

**The dashboard badge says Offline or Not authorized**
- Check that `VITE_REVERB_APP_KEY` in `frontend/.env` matches `REVERB_APP_KEY` in `backend/.env`. Then run `docker compose restart reverb frontend`.
- Check that the Reverb container is running: `docker compose logs reverb`.

**Events stay Pending**
The queue worker isn't running or is using old code. Check `docker compose logs queue`, then run `docker compose exec app php artisan queue:restart`.

**`Secret is not set` when logging in**
Run `docker compose exec app php artisan jwt:secret --force`.
