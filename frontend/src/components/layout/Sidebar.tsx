import { NavLink, useLocation } from 'react-router-dom'
import {
    LayoutDashboard,
    Box,
    Activity,
    Brain,
    GitBranch,
    ScrollText,
    Settings,
    ChevronLeft,
    ChevronRight,
    Zap,
    Bell,
} from 'lucide-react'
import { useState } from 'react'

const navItems = [
    { to: '/', label: 'Fleet Overview', icon: LayoutDashboard },
    { to: '/models', label: 'Model Registry', icon: Box },
    { to: '/health', label: 'Health Monitor', icon: Activity },
    { to: '/decisions', label: 'Decision Center', icon: Brain },
    { to: '/topology', label: 'Topology Map', icon: GitBranch },
    { to: '/audit', label: 'Audit Logs', icon: ScrollText },
    { to: '/alerts', label: 'Alert Config', icon: Bell },
]

export default function Sidebar() {
    const [collapsed, setCollapsed] = useState(false)
    const location = useLocation()

    return (
        <aside
            style={{
                width: collapsed ? 'var(--spacing-sidebar-collapsed)' : 'var(--spacing-sidebar)',
                minHeight: '100vh',
                background: 'var(--color-bg-sidebar)',
                borderRight: '1px solid var(--color-border)',
                display: 'flex',
                flexDirection: 'column',
                transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                position: 'fixed',
                top: 0,
                left: 0,
                zIndex: 50,
                overflow: 'hidden',
            }}
        >
            {/* Logo */}
            <div
                style={{
                    padding: collapsed ? '20px 16px' : '20px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    borderBottom: '1px solid var(--color-border)',
                    minHeight: '72px',
                }}
            >
                <div
                    style={{
                        width: 36,
                        height: 36,
                        borderRadius: 'var(--radius-md)',
                        background: 'linear-gradient(135deg, var(--color-accent-primary), var(--color-accent-secondary))',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}
                >
                    <Zap size={20} color="white" />
                </div>
                {!collapsed && (
                    <div style={{ overflow: 'hidden' }}>
                        <div style={{ fontWeight: 700, fontSize: '15px', whiteSpace: 'nowrap' }}>
                            AI Ops Copilot
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                            Fleet Management
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {navItems.map((item) => {
                    const isActive = location.pathname === item.to ||
                        (item.to !== '/' && location.pathname.startsWith(item.to))

                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={`sidebar-item ${isActive ? 'active' : ''}`}
                            title={item.label}
                        >
                            <item.icon size={20} style={{ flexShrink: 0 }} />
                            {!collapsed && <span>{item.label}</span>}
                        </NavLink>
                    )
                })}
            </nav>

            {/* Collapse Toggle */}
            <div style={{ padding: '12px', borderTop: '1px solid var(--color-border)' }}>
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="sidebar-item"
                    style={{
                        width: '100%',
                        border: 'none',
                        background: 'none',
                    }}
                >
                    {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                    {!collapsed && <span>Collapse</span>}
                </button>
            </div>

            {/* Settings */}
            <div style={{ padding: '0 12px 16px' }}>
                <NavLink
                    to="/settings"
                    className={`sidebar-item ${location.pathname === '/settings' ? 'active' : ''}`}
                >
                    <Settings size={20} style={{ flexShrink: 0 }} />
                    {!collapsed && <span>Settings</span>}
                </NavLink>
            </div>
        </aside>
    )
}
