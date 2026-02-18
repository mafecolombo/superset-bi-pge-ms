import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useSidebar } from './AppShell'

const pageTitles: Record<string, string> = {
  '/':           'Visão Geral',
  '/producao':   'Produção',
  '/pendencias': 'Pendências e Backlog',
  '/processos':  'Processos Novos',
  '/valores':    'Valor da Causa',
  '/explorar':   'Explorar Dados',
}

export default function TopBar() {
  const { toggle } = useSidebar()
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Portal BI'

  return (
    <header className="h-14 shrink-0 flex items-center gap-3 px-4 bg-surface border-b border-gray-200 z-10">
      {/* Hamburger — mobile only */}
      <button
        onClick={toggle}
        className="md:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
        aria-label="Abrir menu"
      >
        <Menu size={20} />
      </button>

      <h1 className="text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>
        {title}
      </h1>
    </header>
  )
}
