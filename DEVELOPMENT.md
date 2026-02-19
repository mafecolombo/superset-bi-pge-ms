# Development Guide — Superset BI Portal PGE-MS

## Architecture overview

```
superset-bi-pge-ms/
├── docker-compose.yml       # Orchestrates all three services
├── superset_config.py       # Superset configuration (embedded mode, CORS, Athena timeouts)
├── .env                     # Secrets for Superset + AWS (not committed)
├── .env.example             # Template for the above
│
├── app/                     # Portal — React frontend + Node token server
│   ├── server/
│   │   └── index.ts         # Express server: guest tokens + query-data proxy
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AppShell.tsx       # Root layout: sidebar + topbar + content
│   │   │   │   ├── Sidebar.tsx        # Left navigation (navy, 240px)
│   │   │   │   └── TopBar.tsx         # Sticky page header
│   │   │   ├── ui/
│   │   │   │   └── Spinner.tsx        # Loading indicator
│   │   │   ├── SupersetDashboard.tsx  # Embedded SDK wrapper (iframe)
│   │   │   └── PendenciasChart.tsx    # Highcharts stacked column — Pendências por Área e Categoria
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx      # Generic page: title + embedded dashboard or placeholder
│   │   │   └── CustomChartsPage.tsx   # Custom charts page (Highcharts, query-driven)
│   │   ├── App.tsx          # Routes — maps each path to a page
│   │   ├── main.tsx         # React entry point
│   │   ├── vite-env.d.ts    # Vite type reference (import.meta.env)
│   │   └── index.css        # TailwindCSS v4 + CSS custom properties (color tokens)
│   ├── vite.config.ts       # Vite: React plugin, Tailwind plugin, proxy /api → :3001
│   ├── package.json
│   └── .env                 # Dashboard UUIDs + Superset URL (not committed)
│
└── volumes/
    └── postgres/            # Postgres data (auto-created, not committed)
```

### Service map

| Service | Container | Host port | Purpose |
|---|---|---|---|
| `superset-postgres` | superset-postgres | 5434 | Superset metadata DB |
| `superset` | superset | 8090 | Apache Superset (BI backend) |
| `portal` | portal | 5173 / 3001 | React UI / guest-token API |

### Pages and routes

| Route | Page | Strategy |
|---|---|---|
| `/` | Visão Geral | `embedDashboard` (Superset SDK) |
| `/producao` | Produção | `embedDashboard` (Superset SDK) |
| `/pendencias` | Pendências | `embedDashboard` (Superset SDK) |
| `/processos` | Processos Novos | `embedDashboard` (Superset SDK) |
| `/valores` | Valor da Causa | `embedDashboard` (Superset SDK) |
| `/explorar` | Explorar Dados | `embedDashboard` (Superset SDK) |
| `/graficos` | Gráficos Customizados | Highcharts + Superset REST API |

---

## How embedding works (Superset SDK)

```
Browser (localhost:5173)
  │
  │ 1. User opens a page
  │ 2. SupersetDashboard calls POST /api/guest-token
  │    └─→ Vite proxy forwards to localhost:3001
  │
Token Server (localhost:3001 / container: superset:8088)
  │ 3. Authenticates with Superset admin credentials
  │ 4. Calls POST /api/v1/security/guest_token/
  │ 5. Returns JWT guest token to browser
  │
Browser (Superset Embedded SDK)
  │ 6. SDK uses the guest token to render an <iframe>
  └─→ iframe points to localhost:8090/superset/embedded/...
```

## How custom charts work (Highcharts + REST API)

```
Browser (localhost:5173)
  │
  │ 1. CustomChartsPage mounts → calls POST /api/query-data
  │    └─→ Vite proxy forwards to localhost:3001
  │
Token Server (localhost:3001)
  │ 2. Authenticates with Superset admin credentials
  │ 3. GET /api/v1/saved_query/{id}  → fetches SQL + database id
  │ 4. POST /api/v1/sqllab/execute/  → runs the SQL against the DB
  │ 5. Returns { columns, data } to the browser
  │
Browser (React + Highcharts)
  │ 6. PendenciasChart auto-detects column roles
  │ 7. Transforms rows → Highcharts stacked series
  └─→ Renders the chart natively (no iframe)
```

---

## Running in development

### 1. First-time setup

```bash
# Clone or navigate to the project
cd superset-bi-pge-ms

# Set up Superset + AWS credentials
cp .env.example .env
# Edit .env with your AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, SUPERSET_SECRET_KEY

# Set up portal env
cp app/.env.example app/.env
# Dashboard IDs can be left empty for now — pages show a placeholder
```

### 2. Start all services

```bash
docker compose up -d
```

First startup takes ~5 minutes (Superset installs the Athena driver).

### 3. Verify services are running

```bash
docker compose ps
docker compose logs -f superset   # Wait for "Running on http://..."
docker compose logs -f portal     # Wait for "VITE ready in..."
```

### 4. Access the apps

| App | URL | Credentials |
|---|---|---|
| **Portal** (your new UI) | http://localhost:5173 | — |
| **Superset** (BI backend) | http://localhost:8090 | admin / admin |

---

## Connecting a dashboard to the portal (SDK embed)

### Step 1 — Build a dashboard in Superset

1. Open Superset at http://localhost:8090
2. Connect to Athena: **Settings → Database Connections → + Database → Amazon Athena**
   - Use the [connection string from README.md](./README.md#connecting-to-athena)
3. Create a dataset from an Athena table
4. Create charts from the dataset
5. Assemble charts into a **Dashboard**

### Step 2 — Enable embedding on the dashboard

1. Open the dashboard
2. Click **⋮ (three dots) → Embed dashboard**
3. Click **Enable embedding** — Superset shows a UUID like `a1b2c3d4-...`
4. Copy the UUID

### Step 3 — Add the UUID to app/.env

```env
# Example: Visão Geral page
VITE_DASHBOARD_OVERVIEW_ID=a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

### Step 4 — Reload the portal

In development, just save the `.env` file — Vite hot-reloads automatically.
If it doesn't refresh, restart the portal container:

```bash
docker compose restart portal
```

---

## Adding a new embedded page (Superset SDK)

### 1. Add a nav item in [app/src/components/layout/Sidebar.tsx](app/src/components/layout/Sidebar.tsx)

```tsx
import { BarChart2 } from 'lucide-react'

const navItems = [
  // ... existing items
  { path: '/nova-pagina', label: 'Nova Página', icon: BarChart2 },
]
```

### 2. Add an env var in [app/.env.example](app/.env.example) and [app/.env](app/.env)

```env
VITE_DASHBOARD_NOVA_PAGINA_ID=
```

### 3. Add a route in [app/src/App.tsx](app/src/App.tsx)

```tsx
<Route
  path="/nova-pagina"
  element={
    <DashboardPage
      title="Nova Página"
      description="Descrição da nova página."
      dashboardId={env.VITE_DASHBOARD_NOVA_PAGINA_ID}
    />
  }
/>
```

---

## Adding a new custom chart (Highcharts)

Use this approach when you need chart types or interactions not available in Superset,
or when the chart needs to integrate with React state (filters, date pickers, etc.).

### Step 1 — Save the SQL query in Superset SQL Lab

1. Open **SQL Lab** at http://localhost:8090/superset/sqllab
2. Write and validate the query
3. Click **Save → Save query** — note the `savedQueryId` from the URL

### Step 2 — Create a chart component in [app/src/components/](app/src/components/)

`PendenciasChart.tsx` is the reference implementation. Copy it as a starting point:

```tsx
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'

export default function MyChart({ data, columns }) {
  // transform data → Highcharts options
  const options: Highcharts.Options = { ... }
  return <HighchartsReact highcharts={Highcharts} options={options} />
}
```

**Column auto-detection** (already in `PendenciasChart`):
- 1st non-numeric column → x-axis categories (group)
- 2nd non-numeric column → series names (stack)
- 1st numeric column → bar values

Override with explicit props if the query columns differ:
```tsx
<PendenciasChart
  data={result.data}
  columns={result.columns}
  groupCol="area_nome"
  stackCol="categoria"
  valueCol="total_pendencias"
/>
```

### Step 3 — Add a card to [CustomChartsPage.tsx](app/src/pages/CustomChartsPage.tsx)

```tsx
<ChartCard title="Meu Novo Gráfico">
  {!loading && !error && result && (
    <MyChart data={result.data} columns={result.columns} />
  )}
</ChartCard>
```

If the chart needs its own query (different `savedQueryId`), call `fetchQueryData(id)`
in a separate `useEffect` with its own state.

---

## Custom charts — best practices and known tradeoffs

### Benefits over `embedDashboard`

- **Full visual control** — colors, interactions, animations, tooltips, drill-downs.
  Nothing is constrained by Superset's chart editor.
- **Native React** — the chart is a real component; you can pass state, compose it,
  animate it, or connect it to filters and date pickers.
- **Any charting library** — Highcharts, ECharts, D3, Recharts. Swap freely; the
  data pipeline stays the same.
- **No iframe overhead** — no cross-origin complexity, no iframe resize hacks.
- **Query stays centralized** — SQL lives in Superset SQL Lab. Analysts can iterate
  on it without touching app code.

### Known tradeoffs and mitigations

#### Column name coupling
The React component depends on the shape of the query result. If a column is renamed
in the saved query, the chart silently breaks.

**Mitigation:** pass explicit `groupCol`, `stackCol`, `valueCol` props instead of
relying on auto-detection. Add a type assertion or runtime check on load:

```tsx
if (!result.columns.find(c => c.name === 'area')) {
  throw new Error('Expected column "area" not found in query result')
}
```

#### No cache — every load hits the database
The `/api/query-data` endpoint calls `sqllab/execute/` directly, bypassing Superset's
query cache. For slow or frequently accessed queries this is wasteful.

**Short-term mitigation:** add a TTL in-memory cache to the Express server:
```ts
const cache = new Map<string, { data: unknown; expiresAt: number }>()
// store result for 10 minutes, reuse on next request within TTL
```

**Long-term:** move to Redis (`CACHE_CONFIG` in `superset_config.py`) or use
`/api/v1/chart/{id}/data/` instead — that endpoint goes through Superset's own
cache layer (requires the query to be saved as a chart, not just a saved SQL query).

#### Superset API is internal / version-sensitive
`/api/v1/sqllab/execute/` is not a public stable contract. It can change between
Superset major versions without notice.

**Mitigation:** pin the Superset Docker image to a specific version tag (not `latest`)
in `docker-compose.yml` and review the changelog when upgrading.

#### Long-running queries may timeout
The endpoint uses `runAsync: false`, which waits for the query to finish synchronously.
Very long queries will hang the request until the Node HTTP timeout is reached.

**Mitigation:** for heavy queries, switch to `runAsync: true` and poll
`/api/v1/query/{key}` until the status is `success`. Alternatively, materialise the
result into a smaller aggregated table so the query itself is fast.

#### Admin credentials can execute any SQL
The token server authenticates as the Superset admin. The `/api/query-data` endpoint
only accepts a `savedQueryId` (not raw SQL), which limits exposure — but the Express
process itself has unrestricted access to Superset.

**Mitigation:** never accept raw SQL from the browser. Keep the `savedQueryId`
whitelist approach as-is. Rotate the admin password and keep it only in server-side
env vars.

### Choosing between embed and custom chart

| Criterion | Use `embedDashboard` | Use Highcharts + API |
|---|---|---|
| Query is heavy / benefits from Superset cache | ✓ | — |
| Need Superset filter bar or drill-down | ✓ | — |
| Iterating fast in Superset chart editor | ✓ | — |
| Need chart type not in Superset | — | ✓ |
| Chart must react to React state/filters | — | ✓ |
| Need to compose chart with other components | — | ✓ |
| Data is small-to-medium, latency not critical | — | ✓ |

---

## Superset's built-in cache system

Superset has three cache layers, all configured in `superset_config.py`.

### Query results cache (`CACHE_CONFIG`)
Stores chart and SQL Lab query results. On repeated requests with the same query +
filters, Superset returns the cached result instead of hitting the database.

```python
CACHE_CONFIG = {
    'CACHE_TYPE': 'RedisCache',          # RedisCache recommended for production
    'CACHE_DEFAULT_TIMEOUT': 86400,      # 24 h in seconds
    'CACHE_KEY_PREFIX': 'superset_results_',
    'CACHE_REDIS_URL': 'redis://redis:6379/0',
}
```

Supported backends: `RedisCache`, `MemcachedCache`, `SimpleCache` (in-process, dev only),
`FileSystemCache`, `NullCache` (disabled).

### Metadata cache (`DATA_CACHE_CONFIG`)
Caches database schema introspection (table and column lists). Avoids repeated
`SHOW COLUMNS` / `INFORMATION_SCHEMA` queries against your data warehouse.

```python
DATA_CACHE_CONFIG = {
    'CACHE_TYPE': 'RedisCache',
    'CACHE_DEFAULT_TIMEOUT': 3600,
    'CACHE_KEY_PREFIX': 'superset_data_',
    'CACHE_REDIS_URL': 'redis://redis:6379/0',
}
```

### Per-chart cache timeout
Each chart has its own **Cache Timeout** field in **Edit chart → Advanced**.
This overrides the global default for that specific chart only.

### Cache warmup (Celery)
Superset can pre-warm the cache on a schedule using Celery workers, so the first
user sees instant results rather than waiting for a cold query.

```python
CELERYBEAT_SCHEDULE = {
    'cache-warmup-hourly': {
        'task': 'superset.tasks.cache.warm_up_cache',
        'schedule': crontab(minute=0),
    },
}
```

> **Note:** The custom Highcharts charts (`/graficos` page) bypass all of Superset's
> cache layers because they call `sqllab/execute/` directly. See the tradeoffs section
> above for mitigation strategies.

---

## Evolving the portal UX

The portal is a standard React + TailwindCSS v4 app.

### Color tokens

Defined in [app/src/index.css](app/src/index.css) as CSS `@theme` variables and
available as Tailwind utilities:

| Token | Hex | Tailwind class |
|---|---|---|
| primary | `#1B3A5C` | `bg-primary`, `text-primary` |
| primary-dark | `#0F2440` | `bg-primary-dark` (sidebar bg) |
| primary-light | `#2A5A8C` | `bg-primary-light` |
| secondary | `#2E7D32` | `bg-secondary` |
| accent | `#D4A843` | `bg-accent` |
| background | `#F5F7FA` | `bg-background` (page bg) |
| surface | `#FFFFFF` | `bg-surface` (card bg) |
| danger | `#C62828` | `text-danger` |

---

## Useful commands

```bash
# View logs
docker compose logs -f portal
docker compose logs -f superset

# Restart a single service after config change
docker compose restart portal
docker compose restart superset

# Full clean restart (wipes Postgres data)
docker compose down -v && docker compose up -d

# Reset admin password
docker exec -it superset superset fab reset-password --username admin --password admin

# Open a shell in the portal container
docker exec -it portal sh
```

---

## Troubleshooting

### Dashboard shows "Failed to load" in the iframe

1. Check that `FEATURE_FLAGS["EMBEDDED_SUPERSET"] = True` is set and Superset was restarted
2. Check that the dashboard has embedding enabled (⋮ → Embed dashboard)
3. Verify the UUID in `app/.env` matches exactly
4. Check token server logs: `docker compose logs portal`

### Custom chart shows "Falha ao carregar dados"

1. Check the token server logs: `docker compose logs portal`
2. Verify the `savedQueryId` in `CustomChartsPage.tsx` matches the query in Superset SQL Lab
3. Confirm the query runs successfully in SQL Lab directly
4. Check that the column names match what `PendenciasChart` expects (or pass explicit
   `groupCol`, `stackCol`, `valueCol` props)

### "AccessDeniedException" when connecting to Athena

The IAM user lacks Athena/S3 permissions. See the [IAM policy in README.md](./README.md#required-aws-iam-permissions).

### Portal hot-reload not working in Docker

The Vite config already sets `usePolling: true`. If still not working, try:
```bash
docker compose restart portal
```

### Superset iframe blocked by browser

If the browser blocks the iframe with a CSP error, `TALISMAN_ENABLED = False` is already
set in `superset_config.py`. Restart Superset and clear the browser cache.
