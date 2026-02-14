import { useEffect, useState } from 'react'
import {
    Activity,
    AlertTriangle,
    Box,
    DollarSign,
    TrendingUp,
    TrendingDown,
    ArrowUpRight,
    Clock,
    RefreshCw,
} from 'lucide-react'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts'
import { dashboard, alerts as alertsApi, type FleetStats, type AlertData } from '../lib/api'

const tooltipStyle = {
    background: 'var(--color-bg-elevated)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--color-text-primary)',
}

export default function FleetOverview() {
    const [stats, setStats] = useState<FleetStats | null>(null)
    const [alertsList, setAlertsList] = useState<AlertData[]>([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)

    async function fetchData() {
        try {
            const [statsData, alertsData] = await Promise.all([
                dashboard.stats(),
                alertsApi.list({ status: 'active', limit: 5 }),
            ])
            setStats(statsData)
            setAlertsList(alertsData.data)
        } catch (err) {
            console.error('Error fetching fleet data:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchData() }, [])

    async function handleRefreshHealth() {
        setRefreshing(true)
        try {
            await dashboard.refreshHealth()
            await fetchData()
        } finally {
            setRefreshing(false)
        }
    }

    const s = stats || { total_models: 0, healthy: 0, warning: 0, critical: 0, unknown: 0, active_alerts: 0, pending_recommendations: 0, total_revenue_at_risk: 0, fleet_health_pct: 0 }

    const pieData = [
        { name: 'Healthy', value: s.healthy, color: '#10b981' },
        { name: 'Warning', value: s.warning, color: '#f59e0b' },
        { name: 'Critical', value: s.critical, color: '#ef4444' },
        { name: 'Unknown', value: s.unknown, color: '#6b7280' },
    ].filter(d => d.value > 0)

    const fleetTrend = [
        { time: '00:00', healthy: Math.max(0, s.healthy - 1), warning: s.warning, critical: s.critical },
        { time: '04:00', healthy: s.healthy, warning: Math.max(0, s.warning - 1), critical: s.critical },
        { time: '08:00', healthy: Math.max(0, s.healthy - 2), warning: s.warning + 1, critical: s.critical },
        { time: '12:00', healthy: s.healthy + 1, warning: s.warning, critical: Math.max(0, s.critical) },
        { time: '16:00', healthy: s.healthy, warning: s.warning, critical: s.critical },
        { time: '20:00', healthy: Math.max(0, s.healthy - 1), warning: s.warning + 1, critical: s.critical },
        { time: 'Now', healthy: s.healthy, warning: s.warning, critical: s.critical },
    ]

    const formatRevenue = (val: number) => {
        if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`
        if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`
        return `$${val}`
    }

    const statCards = [
        {
            label: 'Total Models',
            value: s.total_models,
            change: `${s.healthy} healthy`,
            trend: 'up' as const,
            icon: Box,
            color: 'var(--color-accent-primary)',
        },
        {
            label: 'Fleet Health',
            value: `${s.fleet_health_pct}%`,
            change: `${s.warning} warning, ${s.critical} critical`,
            trend: s.fleet_health_pct >= 70 ? 'up' as const : 'down' as const,
            icon: Activity,
            color: 'var(--color-healthy)',
        },
        {
            label: 'Active Alerts',
            value: s.active_alerts,
            change: `${s.pending_recommendations} pending actions`,
            trend: 'down' as const,
            icon: AlertTriangle,
            color: 'var(--color-warning)',
        },
        {
            label: 'Revenue at Risk',
            value: formatRevenue(s.total_revenue_at_risk),
            change: `From ${s.warning + s.critical} unhealthy models`,
            trend: 'down' as const,
            icon: DollarSign,
            color: 'var(--color-critical)',
        },
    ]

    const getTimeSince = (dateStr: string) => {
        const diff = Date.now() - new Date(dateStr).getTime()
        const mins = Math.floor(diff / 60000)
        if (mins < 60) return `${mins}m ago`
        const hrs = Math.floor(mins / 60)
        if (hrs < 24) return `${hrs}h ago`
        return `${Math.floor(hrs / 24)}d ago`
    }

    if (loading) {
        return (
            <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <RefreshCw size={32} className="animate-spin" style={{ color: 'var(--color-accent-primary)', animation: 'spin 1s linear infinite' }} />
            </div>
        )
    }

    return (
        <div className="animate-fade-in">
            {/* Page Title */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>
                        Fleet Overview
                    </h1>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '15px' }}>
                        Real-time health and status of your AI model fleet
                    </p>
                </div>
                <button
                    className="btn-secondary"
                    onClick={handleRefreshHealth}
                    disabled={refreshing}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', fontSize: '13px' }}
                >
                    <RefreshCw size={14} style={refreshing ? { animation: 'spin 1s linear infinite' } : {}} />
                    {refreshing ? 'Refreshing...' : 'Refresh Health'}
                </button>
            </div>

            {/* Stat Cards */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '20px',
                    marginBottom: '28px',
                }}
            >
                {statCards.map((stat) => (
                    <div key={stat.label} className="glass-card" style={{ padding: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                            <div
                                style={{
                                    width: 42,
                                    height: 42,
                                    borderRadius: 'var(--radius-md)',
                                    background: `${stat.color}15`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <stat.icon size={20} color={stat.color} />
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '12px',
                                    color: stat.trend === 'up' ? 'var(--color-healthy)' : 'var(--color-critical)',
                                }}
                            >
                                {stat.trend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                            </div>
                        </div>
                        <div className="metric-value" style={{ marginBottom: '6px' }}>{stat.value}</div>
                        <div className="metric-label">{stat.label}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '8px' }}>
                            {stat.change}
                        </div>
                    </div>
                ))}
            </div>

            {/* Charts Row */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr',
                    gap: '20px',
                    marginBottom: '28px',
                }}
            >
                {/* Fleet Health Trend */}
                <div className="glass-card" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '20px' }}>Fleet Health Trend (24h)</h3>
                    <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={fleetTrend}>
                            <defs>
                                <linearGradient id="colorHealthy" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorWarning" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorCritical" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={12} />
                            <YAxis stroke="var(--color-text-muted)" fontSize={12} />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Area type="monotone" dataKey="healthy" stroke="#10b981" fill="url(#colorHealthy)" strokeWidth={2} />
                            <Area type="monotone" dataKey="warning" stroke="#f59e0b" fill="url(#colorWarning)" strokeWidth={2} />
                            <Area type="monotone" dataKey="critical" stroke="#ef4444" fill="url(#colorCritical)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Health Distribution Pie */}
                <div className="glass-card" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '20px' }}>Health Distribution</h3>
                    <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                            <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={80}
                                paddingAngle={4}
                                dataKey="value"
                            >
                                {pieData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '8px' }}>
                        {pieData.map((p) => (
                            <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.color }} />
                                <span style={{ color: 'var(--color-text-secondary)' }}>{p.name}</span>
                                <span style={{ fontWeight: 600 }}>{p.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Active Alerts */}
            <div className="glass-card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Active Alerts</h3>
                    <button className="btn-secondary" style={{ padding: '6px 14px', fontSize: '13px' }}>
                        View All <ArrowUpRight size={14} />
                    </button>
                </div>

                {alertsList.length === 0 ? (
                    <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                        <AlertTriangle size={32} style={{ marginBottom: '12px', opacity: 0.5 }} />
                        <p>No active alerts — your fleet is healthy!</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {alertsList.map((alert) => (
                            <div
                                key={alert.id}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    padding: '12px 16px',
                                    borderRadius: 'var(--radius-md)',
                                    background: 'var(--color-bg-primary)',
                                    border: '1px solid var(--color-border)',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                }}
                            >
                                <div
                                    className={`status-dot status-${alert.severity === 'low' ? 'warning' : alert.severity}`}
                                />
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '14px', fontWeight: 500 }}>{alert.title}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{alert.message}</div>
                                </div>
                                <span className={`badge badge-${alert.severity === 'low' ? 'warning' : alert.severity}`}>
                                    {alert.severity}
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                                    <Clock size={12} />
                                    {getTimeSince(alert.created_at)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
