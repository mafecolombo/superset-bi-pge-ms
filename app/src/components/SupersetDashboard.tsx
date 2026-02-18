import { useEffect, useRef, useState } from 'react'
import { embedDashboard } from '@superset-ui/embedded-sdk'
import Spinner from './ui/Spinner'

interface Props {
  /** Dashboard UUID from Superset → ⋮ → Embed dashboard */
  dashboardId: string
}

async function fetchGuestToken(dashboardId: string): Promise<string> {
  const res = await fetch('/api/guest-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dashboardId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error ?? 'Failed to fetch guest token')
  }
  const data = (await res.json()) as { token: string }
  return data.token
}

export default function SupersetDashboard({ dashboardId }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorMsg, setErrorMsg] = useState('')

  const supersetUrl = import.meta.env.VITE_SUPERSET_URL ?? 'http://localhost:8090'

  useEffect(() => {
    if (!mountRef.current) return

    let cancelled = false
    setStatus('loading')
    setErrorMsg('')

    embedDashboard({
      id: dashboardId,
      supersetDomain: supersetUrl,
      mountPoint: mountRef.current,
      fetchGuestToken: () => fetchGuestToken(dashboardId),
      dashboardUiConfig: {
        hideTitle: true,
        hideChartControls: false,
        filters: { expanded: false },
      },
    })
      .then(() => { if (!cancelled) setStatus('ready') })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : String(err))
          setStatus('error')
        }
      })

    return () => { cancelled = true }
  }, [dashboardId, supersetUrl])

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden bg-surface border border-gray-100 shadow-sm">
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface z-10">
          <Spinner label="Carregando dashboard..." />
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface z-10 p-8 text-center">
          <p className="text-danger font-medium">Falha ao carregar dashboard</p>
          <p className="text-gray-400 text-sm max-w-md">{errorMsg}</p>
          <p className="text-gray-400 text-xs mt-2">
            Verifique se o ID do dashboard está correto no arquivo <code>.env</code> e
            se o Superset está rodando em <strong>{supersetUrl}</strong>.
          </p>
        </div>
      )}

      {/* The embedded SDK injects an <iframe> here. CSS in index.css forces it to fill this div. */}
      <div ref={mountRef} className="superset-mount w-full h-full" />
    </div>
  )
}
