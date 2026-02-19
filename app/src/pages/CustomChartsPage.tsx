import { useEffect, useState } from 'react'
import PendenciasChart from '../components/PendenciasChart'
import Spinner from '../components/ui/Spinner'

type Row = Record<string, unknown>
interface Column { name: string; type: string }

interface QueryResult {
  columns: Column[]
  data: Row[]
}

async function fetchQueryData(savedQueryId: number): Promise<QueryResult> {
  const res = await fetch('/api/query-data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ savedQueryId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error ?? 'Falha ao buscar dados da query')
  }
  return res.json() as Promise<QueryResult>
}

// ---------------------------------------------------------------------------
// A generic chart card wrapper
// ---------------------------------------------------------------------------
function ChartCard({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col rounded-xl border border-gray-100 bg-surface shadow-sm overflow-hidden">
      <div className="shrink-0 px-5 py-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-primary">{title}</h3>
      </div>
      <div className="flex-1 min-h-0 p-4" style={{ height: 420 }}>
        {children}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function CustomChartsPage() {
  const [result, setResult]   = useState<QueryResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    fetchQueryData(1)
      .then(setResult)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      {/* Page header */}
      <div>
        <h2 className="text-base font-semibold text-primary">Gráficos Customizados</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Visualizações construídas com Highcharts a partir de queries salvas no Superset.
        </p>
      </div>

      {/* Chart: Pendencias por Area e Categoria */}
      <ChartCard title="Pendências por Área e Categoria">
        {loading && (
          <div className="flex h-full items-center justify-center">
            <Spinner label="Carregando dados..." />
          </div>
        )}

        {!loading && error && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="font-medium text-danger">Falha ao carregar dados</p>
            <p className="text-sm text-gray-400 max-w-md">{error}</p>
          </div>
        )}

        {!loading && !error && result && (
          <PendenciasChart data={result.data} columns={result.columns} />
        )}
      </ChartCard>
    </div>
  )
}
