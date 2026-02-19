/**
 * Token server — generates Superset guest tokens for the Embedded SDK.
 *
 * This runs server-side so that Superset admin credentials are never
 * exposed to the browser. The React app calls POST /api/guest-token
 * (proxied here by Vite in dev, or by nginx in production).
 */
import express from 'express'
import cors from 'cors'

const app = express()
app.use(cors())
app.use(express.json())

const SUPERSET_URL = process.env.SUPERSET_INTERNAL_URL || 'http://superset:8088'
const SUPERSET_USERNAME = process.env.SUPERSET_ADMIN_USERNAME || 'admin'
const SUPERSET_PASSWORD = process.env.SUPERSET_ADMIN_PASSWORD || 'admin'
const PORT = Number(process.env.SERVER_PORT) || 3001

async function getSupersetAccessToken(): Promise<string> {
  const loginRes = await fetch(`${SUPERSET_URL}/api/v1/security/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: SUPERSET_USERNAME,
      password: SUPERSET_PASSWORD,
      provider: 'db',
      refresh: false,
    }),
  })

  if (!loginRes.ok) {
    const text = await loginRes.text()
    throw new Error(`Superset login failed (${loginRes.status}): ${text}`)
  }

  const { access_token: accessToken } = (await loginRes.json()) as { access_token: string }
  return accessToken
}

app.post('/api/guest-token', async (req, res) => {
  const { dashboardId } = req.body as { dashboardId: string }

  if (!dashboardId) {
    res.status(400).json({ error: 'dashboardId is required' })
    return
  }

  try {
    const accessToken = await getSupersetAccessToken()

    const guestRes = await fetch(`${SUPERSET_URL}/api/v1/security/guest_token/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        user: { username: 'guest', first_name: 'Guest', last_name: 'User' },
        resources: [{ type: 'dashboard', id: dashboardId }],
        rls: [],
      }),
    })

    if (!guestRes.ok) {
      const text = await guestRes.text()
      throw new Error(`Guest token request failed (${guestRes.status}): ${text}`)
    }

    const data = (await guestRes.json()) as { token: string }
    res.json({ token: data.token })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[token-server] Error:', message)
    res.status(500).json({ error: message })
  }
})

// ---------------------------------------------------------------------------
// Saved-query data endpoint
// 1. Fetches the saved query metadata (SQL + database) from Superset
// 2. Executes the SQL via /api/v1/sqllab/execute/
// 3. Returns { columns, data } to the React app
// ---------------------------------------------------------------------------
app.post('/api/query-data', async (req, res) => {
  const { savedQueryId } = req.body as { savedQueryId: number }

  if (!savedQueryId) {
    res.status(400).json({ error: 'savedQueryId is required' })
    return
  }

  try {
    const accessToken = await getSupersetAccessToken()
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    }

    // Step 1 — fetch saved query metadata
    const queryRes = await fetch(`${SUPERSET_URL}/api/v1/saved_query/${savedQueryId}`, { headers })
    if (!queryRes.ok) {
      const text = await queryRes.text()
      throw new Error(`Failed to fetch saved query (${queryRes.status}): ${text}`)
    }
    const { result } = (await queryRes.json()) as {
      result: { sql: string; schema: string; database: { id: number } }
    }

    // Step 2 — execute the SQL
    const execRes = await fetch(`${SUPERSET_URL}/api/v1/sqllab/execute/`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        database_id: result.database.id,
        sql: result.sql,
        schema: result.schema || '',
        queryLimit: 10000,
        runAsync: false,
        select_as_cta: false,
      }),
    })
    if (!execRes.ok) {
      const text = await execRes.text()
      throw new Error(`SQL execution failed (${execRes.status}): ${text}`)
    }

    const execData = (await execRes.json()) as {
      data: Record<string, unknown>[]
      columns: { name: string; type: string }[]
      status: string
      error?: string
    }

    if (execData.status === 'failed' || execData.error) {
      throw new Error(execData.error ?? 'Query execution failed')
    }

    res.json({ columns: execData.columns, data: execData.data })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[query-data] Error:', message)
    res.status(500).json({ error: message })
  }
})

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.listen(PORT, () => {
  console.log(`[token-server] Running on http://localhost:${PORT}`)
  console.log(`[token-server] Superset target: ${SUPERSET_URL}`)
})
