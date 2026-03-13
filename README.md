# BI Portal — PGE-MS

BI platform for the Procuradoria-Geral do Estado de Mato Grosso do Sul, built on top of Apache Superset and ClickHouse.

## What's in this repo

| Component | Description |
|---|---|
| **Portal** (`app/`) | React web application — the user-facing BI portal with custom navigation and branding |
| **Superset** | Apache Superset — BI backend for building charts, dashboards, and running SQL queries |
| **ClickHouse** | ClickHouse — primary data source (database `gold`) |
| **Postgres** | Internal metadata database used by Superset |

### How it works

```
User → Portal (localhost:5173)
         │
         │  Superset Embedded SDK (iframe)
         ▼
       Superset (localhost:8090)
         │
         │  SQLAlchemy + clickhouse-connect
         ▼
       ClickHouse (port 8123, database: gold)
```

The portal embeds Superset dashboards inside a custom shell (sidebar, navigation, branding). Charts and data stay in Superset — the portal only provides the UX layer.

---

## Requirements

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- AWS credentials (IAM user or role) with Athena and S3 permissions
- Apple Silicon (M1/M2/M3): Docker Desktop with Rosetta 2 enabled

---

## Setup

### 1. Configure environment variables

```bash
# Superset + AWS credentials
cp .env.example .env

# Portal dashboard UUIDs (fill in after creating dashboards in Superset)
cp app/.env.example app/.env
```

Edit `.env` with your real values:

```env
SUPERSET_SECRET_KEY=change_me_to_a_random_string
CLICKHOUSE_HOST=localhost
CLICKHOUSE_PORT=8123
CLICKHOUSE_USER=default
CLICKHOUSE_PASSWORD=
CLICKHOUSE_DATABASE=gold
```

### 2. Start all services

```bash
docker compose up -d
```

On first startup (~5 min), Superset will automatically install the ClickHouse driver (`clickhouse-connect`), initialize the database, and create the admin user.

Monitor progress:

```bash
docker compose logs -f superset   # wait for "Running on http://..."
docker compose logs -f portal     # wait for "VITE ready in..."
```

### 3. Access the apps

| App | URL | Credentials |
|---|---|---|
| **Portal** | http://localhost:5173 | — |
| **Superset** | http://localhost:8090 | `admin` / `admin` |

---

## Connecting Superset to ClickHouse

In Superset: **Settings → Database Connections → + Database → ClickHouse Connect (Superset)**

Use the following connection string:

```
clickhousedb://default@host.docker.internal:8123/gold
```

| Parameter | Value |
|---|---|
| **Driver** | `clickhouse-connect==0.6.23` (installed automatically on startup) |
| **Dialect** | `clickhousedb` (not `clickhouse`) |
| **Host** | `host.docker.internal` — required when ClickHouse runs on the host machine and Superset inside Docker |
| **Port** | `8123` (HTTP interface) |
| **Database** | `gold` |

> If ClickHouse requires a password, use: `clickhousedb://user:password@host.docker.internal:8123/gold`

---

## Embedding a dashboard in the portal

1. In Superset, build and **publish** a dashboard (toggle from Draft → Published)
2. Open the dashboard → **⋮ → Embed dashboard → Enable embedding** → copy the UUID
3. Add the UUID to `app/.env`:
   ```env
   VITE_DASHBOARD_OVERVIEW_ID=paste-uuid-here
   ```
4. Restart the portal: `docker compose restart portal`
5. Open http://localhost:5173 — the dashboard appears embedded in the portal

---

## Project structure

```
.
├── docker-compose.yml       # All three services: postgres, superset, portal
├── superset_config.py       # Superset config: embedded mode, CSRF, CORS
├── .env.example             # Template for Superset + ClickHouse config
│
├── app/                     # Portal (React + Node token server)
│   ├── server/index.ts      # Express server: generates Superset guest tokens
│   ├── src/                 # React application source
│   └── .env.example         # Template for dashboard UUIDs
│
└── volumes/postgres/        # Postgres data (auto-created, not committed)
```

For a detailed guide on developing and extending the portal, see [DEVELOPMENT.md](./DEVELOPMENT.md).

---

## Useful commands

```bash
docker compose up -d                   # Start all services
docker compose down                    # Stop all services
docker compose down -v                 # Stop and wipe all data (clean slate)
docker compose restart superset        # Apply superset_config.py changes
docker compose restart portal          # Apply app/.env or code changes
docker compose logs -f superset        # Follow Superset logs
docker compose logs -f portal          # Follow portal logs
docker compose ps                      # Check service status

# Reset Superset admin password
docker exec -it superset superset fab reset-password --username admin --password admin
```
