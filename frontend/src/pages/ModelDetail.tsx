import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    ArrowLeft,
    Activity,
    AlertTriangle,
    Clock,
    Cpu,
    Gauge,
    MemoryStick,
    RefreshCw,
    Settings,
    GitBranch,
    DollarSign,
    Tag,
    Box,
} from 'lucide-react'
import {
    LineChart,
    Line,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
} from 'recharts'
import {
    models as modelsApi,
    metrics as metricsApi,
    alerts as alertsApi,
    dependencies as depsApi,
    audit as auditApi,
    type ModelData,
    type MetricData,
    type AlertData,
    type DependencyData,
    type AuditLogData,
} from '../lib/api'

const tooltipStyle = {
    background: 'var(--color-bg-elevated)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--color-text-primary)',
}

const healthColors: Record<string, string> = {
    healthy: '#10b981',
    warning: '#f59e0b',
    critical: '#ef4444',
    unknown: '#6b7280',
}

export default function ModelDetail() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [model, setModel] = useState<ModelData | null>(null)
    const [metricsData, setMetricsData] = useState<MetricData[]>([])
    const [latestMetric, setLatestMetric] = useState<MetricData | null>(null)
    const [modelAlerts, setModelAlerts] = useState<AlertData[]>([])
    const [deps, setDeps] = useState<{ upstream: DependencyData[]; downstream: DependencyData[] }>({ upstream: [], downstream: [] })
    const [auditTrail, setAuditTrail] = useState<AuditLogData[]>([])
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<'metrics' | 'alerts' | 'dependencies' | 'audit'>('metrics')

    useEffect(() => {
        if (!id) return
        setLoading(true)
        Promise.all([
            modelsApi.get(id),
            metricsApi.history(id, 24),
            metricsApi.latest(id),
            alertsApi.list({ limit: 20 }),
            depsApi.forModel(id).catch(() => ({ upstream: [], downstream: [] })),
            auditApi.trail('model', id).catch(() => ({ data: [], count: 0 })),
        ]).then(([m, hist, latest, allAlerts, depData, trail]) => {
            setModel(m)
            setMetricsData(hist.data)
            setLatestMetric(latest)
            setModelAlerts(allAlerts.data.filter(a => a.model_id === id))
            setDeps(depData)
            setAuditTrail(trail.data)
        }).catch(err => console.error('Error loading model detail:', err))
            .finally(() => setLoading(false))
    }, [id])

    if (loading) {
        return (
            <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <RefreshCw size={32} style={{ color: 'var(--color-accent-primary)', animation: 'spin 1s linear infinite' }} />
            </div>
        )
    }

    if (!model) {
        return (
            <div className="animate-fade-in" style={{ textAlign: 'center', padding: '80px 0' }}>
                <Box size={48} style={{ color: 'var(--color-text-muted)', marginBottom: '16px' }} />
                <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>Model Not Found</h2>
                <button className="btn-secondary" onClick={() => navigate('/models')}>Back to Registry</button>
            </div>
        )
    }

    const color = healthColors[model.health_status] || healthColors.unknown

    const chartData = metricsData.map(m => ({
        time: new Date(m.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        latency_p50: m.latency_p50,
        latency_p95: m.latency_p95,
        error_rate: m.error_rate,
        cpu: m.cpu_utilization,
        memory: m.memory_utilization,
        drift: m.data_drift_score,
    }))

    const formatRevenue = (val: number) => {
        if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`
        if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`
        return val > 0 ? `$${val}` : '—'
    }

    const getTimeSince = (dateStr: string) => {
        const diff = Date.now() - new Date(dateStr).getTime()
        const mins = Math.floor(diff / 60000)
        if (mins < 60) return `${mins}m ago`
        const hrs = Math.floor(mins / 60)
        if (hrs < 24) return `${hrs}h ago`
        return `${Math.floor(hrs / 24)}d ago`
    }

    const gaugeCards = latestMetric ? [
        { label: 'Latency p95', value: `${latestMetric.latency_p95?.toFixed(0) || '—'}ms`, icon: Gauge, color: (latestMetric.latency_p95 || 0) > 500 ? 'var(--color-warning)' : 'var(--color-healthy)' },
        { label: 'Error Rate', value: `${((latestMetric.error_rate || 0) * 100).toFixed(2)}%`, icon: AlertTriangle, color: (latestMetric.error_rate || 0) > 0.05 ? 'var(--color-critical)' : 'var(--color-healthy)' },
        { label: 'Throughput', value: `${latestMetric.throughput?.toFixed(0) || '—'} rps`, icon: Activity, color: 'var(--color-accent-primary)' },
        { label: 'CPU', value: `${latestMetric.cpu_utilization?.toFixed(0) || '—'}%`, icon: Cpu, color: (latestMetric.cpu_utilization || 0) > 80 ? 'var(--color-warning)' : 'var(--color-healthy)' },
        { label: 'Memory', value: `${latestMetric.memory_utilization?.toFixed(0) || '—'}%`, icon: MemoryStick, color: (latestMetric.memory_utilization || 0) > 85 ? 'var(--color-warning)' : 'var(--color-healthy)' },
        { label: 'Data Drift', value: latestMetric.data_drift_score?.toFixed(3) || '—', icon: Activity, color: (latestMetric.data_drift_score || 0) > 0.2 ? 'var(--color-critical)' : 'var(--color-healthy)' },
    ] : []

    const tabs = [
        { key: 'metrics' as const, label: 'Metrics', count: chartData.length },
        { key: 'alerts' as const, label: 'Alerts', count: modelAlerts.length },
        { key: 'dependencies' as const, label: 'Dependencies', count: deps.upstream.length + deps.downstream.length },
        { key: 'audit' as const, label: 'Activity', count: auditTrail.length },
    ]

    return (
        <div className="animate-fade-in">
            {/* Back + Header */}
            <button
                onClick={() => navigate('/models')}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer', marginBottom: '20px', padding: 0 }}
            >
                <ArrowLeft size={16} /> Back to Models
            </button>

            {/* Model Header Card */}
            <div className="glass-card" style={{ padding: '28px', marginBottom: '24px', borderLeft: `4px solid ${color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                            <h1 style={{ fontSize: '26px', fontWeight: 700 }}>{model.name}</h1>
                            <span className={`badge badge-${model.health_status}`}>{model.health_status}</span>
                            <span style={{ fontSize: '12px', padding: '3px 10px', borderRadius: '12px', background: 'var(--color-bg-primary)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}>
                                {model.lifecycle_stage}
                            </span>
                        </div>
                        {model.description && (
                            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '14px', maxWidth: '600px', lineHeight: '1.5' }}>
                                {model.description}
                            </p>
                        )}
                        <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Settings size={13} /> {model.framework}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Tag size={13} /> v{model.version}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Box size={13} /> {model.deployment_environment}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><DollarSign size={13} /> {formatRevenue(model.revenue_attribution)}</span>
                            {model.owner_team && <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Activity size={13} /> {model.owner_team}</span>}
                        </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>Criticality</div>
                        <div style={{ display: 'flex', gap: '3px' }}>
                            {[1, 2, 3, 4, 5].map(i => (
                                <div key={i} style={{
                                    width: 8, height: 24, borderRadius: '3px',
                                    background: i <= model.business_criticality ? color : 'var(--color-bg-primary)',
                                    border: '1px solid var(--color-border)',
                                }} />
                            ))}
                        </div>
                    </div>
                </div>

                {model.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '14px' }}>
                        {model.tags.map(tag => (
                            <span key={tag} style={{
                                fontSize: '11px', padding: '3px 10px', borderRadius: '12px',
                                background: 'var(--color-bg-primary)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)',
                            }}>{tag}</span>
                        ))}
                    </div>
                )}
            </div>

            {/* Gauge Cards */}
            {gaugeCards.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '14px', marginBottom: '24px' }}>
                    {gaugeCards.map(card => (
                        <div key={card.label} className="glass-card" style={{ padding: '16px', textAlign: 'center' }}>
                            <card.icon size={18} color={card.color} style={{ marginBottom: '8px' }} />
                            <div style={{ fontSize: '18px', fontWeight: 700, color: card.color, marginBottom: '3px' }}>{card.value}</div>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{card.label}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '1px solid var(--color-border)', paddingBottom: '4px' }}>
                {tabs.map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        style={{
                            padding: '8px 18px', fontSize: '13px', fontWeight: 500,
                            borderRadius: 'var(--radius-md) var(--radius-md) 0 0', cursor: 'pointer',
                            border: 'none',
                            background: activeTab === tab.key ? 'var(--color-bg-card)' : 'transparent',
                            color: activeTab === tab.key ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                            borderBottom: activeTab === tab.key ? '2px solid var(--color-accent-primary)' : '2px solid transparent',
                            transition: 'all 0.15s ease',
                        }}
                    >
                        {tab.label}
                        {tab.count > 0 && (
                            <span style={{ marginLeft: '6px', fontSize: '11px', padding: '1px 6px', borderRadius: '10px', background: 'var(--color-bg-primary)', color: 'var(--color-text-muted)' }}>
                                {tab.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'metrics' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div className="glass-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Latency (ms)</h3>
                        <ResponsiveContainer width="100%" height={220}>
                            <LineChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={11} />
                                <YAxis stroke="var(--color-text-muted)" fontSize={11} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Line type="monotone" dataKey="latency_p50" stroke="#10b981" strokeWidth={2} dot={false} name="p50" />
                                <Line type="monotone" dataKey="latency_p95" stroke="#f59e0b" strokeWidth={2} dot={false} name="p95" />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="glass-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Error Rate</h3>
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="errGrad2" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={11} />
                                <YAxis stroke="var(--color-text-muted)" fontSize={11} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Area type="monotone" dataKey="error_rate" stroke="#ef4444" fill="url(#errGrad2)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="glass-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Resource Utilization</h3>
                        <ResponsiveContainer width="100%" height={220}>
                            <LineChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={11} />
                                <YAxis stroke="var(--color-text-muted)" fontSize={11} domain={[0, 100]} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Line type="monotone" dataKey="cpu" stroke="#8b5cf6" strokeWidth={2} dot={false} name="CPU" />
                                <Line type="monotone" dataKey="memory" stroke="#06b6d4" strokeWidth={2} dot={false} name="Memory" />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="glass-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Data Drift Score</h3>
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="driftGrad2" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={11} />
                                <YAxis stroke="var(--color-text-muted)" fontSize={11} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Area type="monotone" dataKey="drift" stroke="#8b5cf6" fill="url(#driftGrad2)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {activeTab === 'alerts' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {modelAlerts.length === 0 ? (
                        <div className="glass-card" style={{ padding: '50px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                            <AlertTriangle size={36} style={{ marginBottom: '10px', opacity: 0.4 }} />
                            <p>No alerts for this model.</p>
                        </div>
                    ) : modelAlerts.map(alert => (
                        <div key={alert.id} className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div className={`status-dot status-${alert.severity === 'low' ? 'warning' : alert.severity}`} />
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '14px', fontWeight: 500 }}>{alert.title}</div>
                                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{alert.message}</div>
                            </div>
                            <span className={`badge badge-${alert.severity === 'low' ? 'warning' : alert.severity}`}>{alert.severity}</span>
                            <span style={{ fontSize: '12px', padding: '3px 10px', borderRadius: '12px', background: alert.status === 'resolved' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)', color: alert.status === 'resolved' ? '#10b981' : '#f59e0b' }}>
                                {alert.status}
                            </span>
                            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={12} /> {getTimeSince(alert.created_at)}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {activeTab === 'dependencies' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div className="glass-card" style={{ padding: '22px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <GitBranch size={16} /> Upstream ({deps.upstream.length})
                        </h3>
                        {deps.upstream.length === 0 ? (
                            <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>No upstream dependencies.</p>
                        ) : deps.upstream.map(d => (
                            <div key={d.id} style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-primary)', border: '1px solid var(--color-border)', marginBottom: '8px', fontSize: '13px' }}>
                                <div style={{ fontWeight: 500 }}>{d.source_model_id.slice(0, 8)}</div>
                                <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>{d.dependency_type}{d.description ? ` · ${d.description}` : ''}</div>
                            </div>
                        ))}
                    </div>
                    <div className="glass-card" style={{ padding: '22px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <GitBranch size={16} style={{ transform: 'rotate(180deg)' }} /> Downstream ({deps.downstream.length})
                        </h3>
                        {deps.downstream.length === 0 ? (
                            <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>No downstream dependencies.</p>
                        ) : deps.downstream.map(d => (
                            <div key={d.id} style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-primary)', border: '1px solid var(--color-border)', marginBottom: '8px', fontSize: '13px' }}>
                                <div style={{ fontWeight: 500 }}>{d.target_model_id.slice(0, 8)}</div>
                                <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>{d.dependency_type}{d.description ? ` · ${d.description}` : ''}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'audit' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {auditTrail.length === 0 ? (
                        <div className="glass-card" style={{ padding: '50px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                            <Clock size={36} style={{ marginBottom: '10px', opacity: 0.4 }} />
                            <p>No activity recorded for this model.</p>
                        </div>
                    ) : auditTrail.map(log => (
                        <div key={log.id} className="glass-card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                                width: 32, height: 32, borderRadius: 'var(--radius-md)',
                                background: 'var(--color-accent-primary)15', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <Settings size={14} color="var(--color-accent-primary)" />
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '13px', fontWeight: 500 }}>{log.action}</div>
                                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>by {log.actor}</div>
                            </div>
                            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={12} /> {getTimeSince(log.created_at)}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
