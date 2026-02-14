import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import FleetOverview from './pages/FleetOverview'
import ModelsPage from './pages/ModelsPage'
import ModelDetail from './pages/ModelDetail'
import HealthMonitor from './pages/HealthMonitor'
import DecisionCenter from './pages/DecisionCenter'
import TopologyMap from './pages/TopologyMap'
import AuditLogs from './pages/AuditLogs'
import AlertConfig from './pages/AlertConfig'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: 1,
    },
  },
})

function AppLayout() {
  const [sidebarCollapsed] = useState(false)
  const sidebarWidth = sidebarCollapsed ? 'var(--spacing-sidebar-collapsed)' : 'var(--spacing-sidebar)'

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <div
        style={{
          flex: 1,
          marginLeft: sidebarWidth,
          transition: 'margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <Header sidebarWidth={sidebarWidth} />
        <main
          style={{
            padding: '32px',
            paddingTop: 'calc(72px + 32px)',
            maxWidth: '1440px',
            margin: '0 auto',
          }}
        >
          <Routes>
            <Route path="/" element={<FleetOverview />} />
            <Route path="/models" element={<ModelsPage />} />
            <Route path="/models/:id" element={<ModelDetail />} />
            <Route path="/health" element={<HealthMonitor />} />
            <Route path="/decisions" element={<DecisionCenter />} />
            <Route path="/topology" element={<TopologyMap />} />
            <Route path="/audit" element={<AuditLogs />} />
            <Route path="/alerts" element={<AlertConfig />} />
            <Route path="/settings" element={<SettingsPlaceholder />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function SettingsPlaceholder() {
  return (
    <div className="animate-fade-in">
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>Settings</h1>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: '15px' }}>
        Platform configuration and preferences — coming soon.
      </p>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
