import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  Clock,
  Scale,
  DollarSign,
  Search,
  BarChart2,
} from 'lucide-react'
import { useSidebar } from './AppShell'

const navItems = [
  { path: '/',          label: 'Visão Geral',       icon: LayoutDashboard },
  { path: '/producao',  label: 'Produção',           icon: FileText },
  { path: '/pendencias',label: 'Pendências',         icon: Clock },
  { path: '/processos', label: 'Processos Novos',    icon: Scale },
  { path: '/valores',   label: 'Valor da Causa',     icon: DollarSign },
  { path: '/explorar',  label: 'Explorar Dados',     icon: Search },
  { path: '/graficos',  label: 'Gráficos Customiz.', icon: BarChart2 },
]

export default function Sidebar() {
  const { isOpen, close } = useSidebar()

  return (
    <aside
      className={[
        'fixed md:static inset-y-0 left-0 z-30',
        'w-60 flex flex-col shrink-0 bg-gray-100 border-r border-gray-200',
        'transition-transform duration-300 ease-in-out',
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
      ].join(' ')}
    >
      {/* Brand */}
      <div className="flex flex-col items-center px-4 py-5 border-b border-gray-200">
        <img src="/logo-pge.png" alt="PGE-MS" className="mb-3 h-20 w-auto" />
        <p className="text-sm font-bold tracking-wide" style={{ color: 'var(--color-primary)' }}>PGE-MS</p>
        <p className="text-xs mt-0.5 text-gray-500">Portal de Business Intelligence</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            onClick={close}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
                isActive
                  ? 'bg-primary text-white font-medium'
                  : 'text-primary hover:bg-primary hover:text-white',
              ].join(' ')
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
