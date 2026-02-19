import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import DashboardPage from './pages/DashboardPage'
import CustomChartsPage from './pages/CustomChartsPage'

// Dashboard IDs come from environment variables.
// Set them in app/.env after creating dashboards in Superset.
const env = import.meta.env

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                title="Visão Geral"
                description="Painel executivo com KPIs e evolução mensal da produtividade da PGE-MS."
                dashboardId={env.VITE_DASHBOARD_OVERVIEW_ID}
              />
            }
          />
          <Route
            path="/producao"
            element={
              <DashboardPage
                title="Produção"
                description="Peças elaboradas e finalizadas por chefia, procurador e categoria."
                dashboardId={env.VITE_DASHBOARD_PRODUCAO_ID}
              />
            }
          />
          <Route
            path="/pendencias"
            element={
              <DashboardPage
                title="Pendências e Backlog"
                description="Evolução do estoque de pendências por área e tipo."
                dashboardId={env.VITE_DASHBOARD_PENDENCIAS_ID}
              />
            }
          />
          <Route
            path="/processos"
            element={
              <DashboardPage
                title="Processos Novos"
                description="Volume de novos processos distribuídos por chefia e assunto."
                dashboardId={env.VITE_DASHBOARD_PROCESSOS_ID}
              />
            }
          />
          <Route
            path="/valores"
            element={
              <DashboardPage
                title="Valor da Causa"
                description="Distribuição e ranking por faixa de valor e assunto."
                dashboardId={env.VITE_DASHBOARD_VALORES_ID}
              />
            }
          />
          <Route
            path="/explorar"
            element={
              <DashboardPage
                title="Explorar Dados"
                description="Dashboard livre para exploração dos dados disponíveis no Athena."
                dashboardId={env.VITE_DASHBOARD_EXPLORAR_ID}
              />
            }
          />
          <Route path="/graficos" element={<CustomChartsPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  )
}
