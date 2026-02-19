import { Settings } from 'lucide-react'
import SupersetDashboard from '../components/SupersetDashboard'

interface Props {
  /** Page heading shown in the content area */
  title: string
  /** Optional description shown below the heading */
  description?: string
  /** Superset dashboard UUID — from VITE_DASHBOARD_* env var */
  dashboardId: string | undefined
}

/**
 * Generic page that embeds one Superset dashboard.
 * Each route in App.tsx passes a different dashboardId from env vars.
 */
export default function DashboardPage({ title, description, dashboardId }: Props) {
  if (!dashboardId) {
    return (
      <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-primary">{title}</h2>
          {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
        </div>

        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-gray-300 bg-surface py-20 text-center">
          <Settings size={32} className="text-gray-300" />
          <div>
            <p className="font-medium text-gray-500">Dashboard não configurado</p>
            <p className="text-sm text-gray-400 mt-1 max-w-sm">
              Crie um dashboard no Superset, copie o UUID em{' '}
              <strong>⋮ → Embed dashboard</strong>, e adicione ao arquivo{' '}
              <code className="bg-gray-100 px-1 rounded text-xs">app/.env</code>.
            </p>
          </div>
          <a
            href="http://localhost:8090"
            target="_blank"
            rel="noreferrer"
            className="mt-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            Abrir Superset
          </a>
        </div>
      </div>
    )
  }

  // Full-height flex layout: fixed header + dashboard fills remaining space
  return (
    <div className="flex flex-col h-full">
      <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3">
        <h2 className="text-base font-semibold text-primary">{title}</h2>
        {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
      </div>

      <div className="flex-1 min-h-0 px-4 sm:px-6 pb-4 sm:pb-5">
        <SupersetDashboard dashboardId={dashboardId} />
      </div>
    </div>
  )
}
