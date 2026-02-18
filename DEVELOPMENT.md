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
│   │   └── index.ts         # Express server: generates Superset guest tokens
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AppShell.tsx     # Root layout: sidebar + topbar + content
│   │   │   │   ├── Sidebar.tsx      # Left navigation (navy, 240px)
│   │   │   │   └── TopBar.tsx       # Sticky page header
│   │   │   ├── ui/
│   │   │   │   └── Spinner.tsx      # Loading indicator
│   │   │   └── SupersetDashboard.tsx  # Embedded SDK wrapper (iframe)
│   │   ├── pages/
│   │   │   └── DashboardPage.tsx    # Generic page: title + embedded dashboard or placeholder
│   │   ├── App.tsx          # Routes — maps each path to a DashboardPage
│   │   ├── main.tsx         # React entry point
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

### How embedding works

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

## Connecting a dashboard to the portal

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

## Adding a new page

### 1. Add a nav item in [app/src/components/layout/Sidebar.tsx](app/src/components/layout/Sidebar.tsx)

```tsx
import { BarChart2 } from 'lucide-react'

const navItems = [
  // ... existing items
  { path: '/nova-pagina', label: 'Nova Página', icon: BarChart2 },
]
```

### 2. Add a page title in [app/src/components/layout/TopBar.tsx](app/src/components/layout/TopBar.tsx)

```tsx
const pageTitles: Record<string, string> = {
  // ... existing titles
  '/nova-pagina': 'Nova Página',
}
```

### 3. Add an env var in [app/.env.example](app/.env.example) and [app/.env](app/.env)

```env
VITE_DASHBOARD_NOVA_PAGINA_ID=
```

### 4. Add a route in [app/src/App.tsx](app/src/App.tsx)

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

## Evolving the portal UX

The portal is a standard React + TailwindCSS v4 app. You can add custom components
alongside the embedded Superset dashboards.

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

### Adding a custom component page (without Superset)

If you want a page with custom React charts (e.g. using Recharts) instead of an embedded
Superset dashboard, create a new page component in `app/src/pages/` and register it in
`App.tsx` directly — skip `DashboardPage`.

### Calling Superset's REST API

For advanced use cases (e.g. showing chart data in a custom layout), you can call
Superset's REST API directly from the portal's token server. The token server already
authenticates with Superset, so you can add new Express endpoints that proxy API calls:

```typescript
// In app/server/index.ts
app.get('/api/superset/charts', async (_req, res) => {
  const token = await getSupersetAccessToken()
  const r = await fetch(`${SUPERSET_URL}/api/v1/chart/`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  res.json(await r.json())
})
```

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
