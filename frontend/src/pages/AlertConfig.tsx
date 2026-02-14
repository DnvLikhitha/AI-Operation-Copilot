import { useEffect, useState } from 'react'
import {
    Bell,
    Plus,
    X,
    AlertTriangle,
    Clock,
    CheckCircle,
    XCircle,
    Filter,
    RefreshCw,
    Eye,
    EyeOff,
    Trash2,
} from 'lucide-react'
import { alerts as alertsApi, models as modelsApi, type AlertData, type ModelData } from '../lib/api'

interface AlertRule {
    id: string
    name: string
    metric: string
    operator: string
    threshold: number
    severity: string
    enabled: boolean
    model_id: string | null
}

const METRIC_OPTIONS = [
    { value: 'latency_p95', label: 'Latency p95 (ms)' },
    { value: 'error_rate', label: 'Error Rate' },
    { value: 'cpu_utilization', label: 'CPU Utilization (%)' },
    { value: 'memory_utilization', label: 'Memory Utilization (%)' },
    { value: 'data_drift_score', label: 'Data Drift Score' },
    { value: 'throughput', label: 'Throughput (rps)' },
]

const OPERATOR_OPTIONS = [
    { value: '>', label: '>' },
    { value: '>=', label: '≥' },
    { value: '<', label: '<' },
    { value: '<=', label: '≤' },
    { value: '==', label: '=' },
]

const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical']

export default function AlertConfig() {
    const [activeAlerts, setActiveAlerts] = useState<AlertData[]>([])
    const [models, setModels] = useState<ModelData[]>([])
    const [loading, setLoading] = useState(true)
    const [rules, setRules] = useState<AlertRule[]>(() => {
        const stored = localStorage.getItem('alert_rules')
        return stored ? JSON.parse(stored) : defaultRules()
    })
    const [showCreateRule, setShowCreateRule] = useState(false)
    const [filterSeverity, setFilterSeverity] = useState('all')
    const [filterStatus, setFilterStatus] = useState('all')

    // New rule form state
    const [newRule, setNewRule] = useState<Omit<AlertRule, 'id'>>({
        name: '',
        metric: 'latency_p95',
        operator: '>',
        threshold: 500,
        severity: 'medium',
        enabled: true,
        model_id: null,
    })

    function defaultRules(): AlertRule[] {
        return [
            { id: '1', name: 'High Latency', metric: 'latency_p95', operator: '>', threshold: 500, severity: 'high', enabled: true, model_id: null },
            { id: '2', name: 'Error Spike', metric: 'error_rate', operator: '>', threshold: 0.05, severity: 'critical', enabled: true, model_id: null },
            { id: '3', name: 'CPU Overload', metric: 'cpu_utilization', operator: '>', threshold: 90, severity: 'high', enabled: true, model_id: null },
            { id: '4', name: 'Memory Pressure', metric: 'memory_utilization', operator: '>', threshold: 85, severity: 'medium', enabled: true, model_id: null },
            { id: '5', name: 'Drift Detected', metric: 'data_drift_score', operator: '>', threshold: 0.2, severity: 'high', enabled: true, model_id: null },
        ]
    }

    useEffect(() => {
        localStorage.setItem('alert_rules', JSON.stringify(rules))
    }, [rules])

    useEffect(() => {
        Promise.all([
            alertsApi.list({ limit: 50 }),
            modelsApi.list({ limit: 50 }),
        ]).then(([a, m]) => {
            setActiveAlerts(a.data)
            setModels(m.data)
        }).finally(() => setLoading(false))
    }, [])

    const filteredAlerts = activeAlerts.filter(a => {
        if (filterSeverity !== 'all' && a.severity !== filterSeverity) return false
        if (filterStatus !== 'all' && a.status !== filterStatus) return false
        return true
    })

    const handleAcknowledge = async (alertId: string) => {
        try {
            const updated = await alertsApi.update(alertId, { status: 'acknowledged', acknowledged_by: 'admin' })
            setActiveAlerts(prev => prev.map(a => a.id === alertId ? updated : a))
        } catch (err) {
            console.error('Failed to acknowledge alert:', err)
        }
    }

    const handleResolve = async (alertId: string) => {
        try {
            const updated = await alertsApi.update(alertId, { status: 'resolved' })
            setActiveAlerts(prev => prev.map(a => a.id === alertId ? updated : a))
        } catch (err) {
            console.error('Failed to resolve alert:', err)
        }
    }

    const addRule = () => {
        if (!newRule.name.trim()) return
        const rule: AlertRule = { ...newRule, id: Date.now().toString() }
        setRules(prev => [...prev, rule])
        setShowCreateRule(false)
        setNewRule({ name: '', metric: 'latency_p95', operator: '>', threshold: 500, severity: 'medium', enabled: true, model_id: null })
    }

    const toggleRule = (id: string) => {
        setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r))
    }

    const deleteRule = (id: string) => {
        setRules(prev => prev.filter(r => r.id !== id))
    }

    const getTimeSince = (dateStr: string) => {
        const diff = Date.now() - new Date(dateStr).getTime()
        const mins = Math.floor(diff / 60000)
        if (mins < 60) return `${mins}m ago`
        const hrs = Math.floor(mins / 60)
        if (hrs < 24) return `${hrs}h ago`
        return `${Math.floor(hrs / 24)}d ago`
    }

    const severityColors: Record<string, string> = {
        low: '#6b7280',
        medium: '#f59e0b',
        high: '#f97316',
        critical: '#ef4444',
    }

    const statusIcons: Record<string, typeof CheckCircle> = {
        active: AlertTriangle,
        acknowledged: Eye,
        resolved: CheckCircle,
        dismissed: XCircle,
    }

    const alertStats = {
        total: activeAlerts.length,
        active: activeAlerts.filter(a => a.status === 'active').length,
        acknowledged: activeAlerts.filter(a => a.status === 'acknowledged').length,
        resolved: activeAlerts.filter(a => a.status === 'resolved').length,
    }

    const inputStyle: React.CSSProperties = {
        padding: '8px 12px',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)',
        background: 'var(--color-bg-primary)',
        color: 'var(--color-text-primary)',
        fontSize: '13px',
        outline: 'none',
    }

    if (loading) {
        return (
            <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <RefreshCw size={32} style={{ color: 'var(--color-accent-primary)', animation: 'spin 1s linear infinite' }} />
            </div>
        )
    }

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '4px' }}>
                        <Bell size={24} style={{ display: 'inline', marginRight: '10px', color: 'var(--color-accent-primary)' }} />
                        Alert Configuration
                    </h1>
                    <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>Manage alert rules and view active alerts across your model fleet.</p>
                </div>
            </div>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '28px' }}>
                {[
                    { label: 'Total Alerts', value: alertStats.total, color: 'var(--color-text-primary)', icon: Bell },
                    { label: 'Active', value: alertStats.active, color: '#ef4444', icon: AlertTriangle },
                    { label: 'Acknowledged', value: alertStats.acknowledged, color: '#f59e0b', icon: Eye },
                    { label: 'Resolved', value: alertStats.resolved, color: '#10b981', icon: CheckCircle },
                ].map(stat => (
                    <div key={stat.label} className="glass-card" style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{
                            width: 42, height: 42, borderRadius: 'var(--radius-md)',
                            background: `${stat.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <stat.icon size={20} color={stat.color} />
                        </div>
                        <div>
                            <div style={{ fontSize: '22px', fontWeight: 700, color: stat.color }}>{stat.value}</div>
                            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{stat.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Two Column Layout: Rules | Alerts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '20px' }}>
                {/* Alert Rules Column */}
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h2 style={{ fontSize: '18px', fontWeight: 600 }}>Alert Rules</h2>
                        <button className="btn-primary" style={{ fontSize: '12px', padding: '6px 14px' }} onClick={() => setShowCreateRule(!showCreateRule)}>
                            {showCreateRule ? <><X size={14} /> Cancel</> : <><Plus size={14} /> Add Rule</>}
                        </button>
                    </div>

                    {/* Create Rule Form */}
                    {showCreateRule && (
                        <div className="glass-card" style={{ padding: '20px', marginBottom: '14px', borderLeft: '4px solid var(--color-accent-primary)' }}>
                            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '14px' }}>New Alert Rule</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <input
                                    style={inputStyle}
                                    placeholder="Rule name"
                                    value={newRule.name}
                                    onChange={e => setNewRule(p => ({ ...p, name: e.target.value }))}
                                />
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px', gap: '8px' }}>
                                    <select style={inputStyle} value={newRule.metric} onChange={e => setNewRule(p => ({ ...p, metric: e.target.value }))}>
                                        {METRIC_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                    <select style={inputStyle} value={newRule.operator} onChange={e => setNewRule(p => ({ ...p, operator: e.target.value }))}>
                                        {OPERATOR_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                    <input
                                        type="number"
                                        style={inputStyle}
                                        value={newRule.threshold}
                                        onChange={e => setNewRule(p => ({ ...p, threshold: Number(e.target.value) }))}
                                    />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                    <select style={inputStyle} value={newRule.severity} onChange={e => setNewRule(p => ({ ...p, severity: e.target.value }))}>
                                        {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                                    </select>
                                    <select style={inputStyle} value={newRule.model_id || ''} onChange={e => setNewRule(p => ({ ...p, model_id: e.target.value || null }))}>
                                        <option value="">All Models</option>
                                        {models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                    </select>
                                </div>
                                <button className="btn-primary" style={{ fontSize: '13px', marginTop: '4px' }} onClick={addRule}>
                                    <Plus size={14} /> Create Rule
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Rule List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {rules.map(rule => (
                            <div key={rule.id} className="glass-card" style={{
                                padding: '14px 18px', opacity: rule.enabled ? 1 : 0.5,
                                transition: 'all 0.2s ease',
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <div style={{ fontWeight: 500, fontSize: '14px' }}>{rule.name}</div>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <button
                                            onClick={() => toggleRule(rule.id)}
                                            style={{ padding: '3px 8px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', background: 'transparent', cursor: 'pointer', color: 'var(--color-text-muted)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                            {rule.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                                            {rule.enabled ? 'On' : 'Off'}
                                        </button>
                                        <button
                                            onClick={() => deleteRule(rule.id)}
                                            style={{ padding: '3px 8px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(239,68,68,0.3)', background: 'transparent', cursor: 'pointer', color: '#ef4444', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                                    <span style={{ color: severityColors[rule.severity], fontWeight: 500 }}>{rule.severity}</span>
                                    {' · '}
                                    {METRIC_OPTIONS.find(m => m.value === rule.metric)?.label || rule.metric}
                                    {` ${rule.operator} ${rule.threshold}`}
                                    {rule.model_id && ` · ${models.find(m => m.id === rule.model_id)?.name || rule.model_id.slice(0, 8)}`}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Alert Feed Column */}
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h2 style={{ fontSize: '18px', fontWeight: 600 }}>Alert Feed</h2>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Filter size={14} color="var(--color-text-muted)" />
                                <select className="filter-select" value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)} style={inputStyle}>
                                    <option value="all">All Severities</option>
                                    {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                                </select>
                                <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={inputStyle}>
                                    <option value="all">All Statuses</option>
                                    <option value="active">Active</option>
                                    <option value="acknowledged">Acknowledged</option>
                                    <option value="resolved">Resolved</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '600px', overflowY: 'auto' }}>
                        {filteredAlerts.length === 0 ? (
                            <div className="glass-card" style={{ padding: '50px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                <CheckCircle size={36} style={{ marginBottom: '10px', opacity: 0.4 }} />
                                <p>No alerts matching your filters.</p>
                            </div>
                        ) : filteredAlerts.map(alert => {
                            const StatusIcon = statusIcons[alert.status] || AlertTriangle
                            const modelName = models.find(m => m.id === alert.model_id)?.name || alert.model_id.slice(0, 8)
                            return (
                                <div key={alert.id} className="glass-card" style={{
                                    padding: '14px 18px',
                                    borderLeft: `3px solid ${severityColors[alert.severity] || '#6b7280'}`,
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <StatusIcon size={16} color={severityColors[alert.severity]} />
                                            <span style={{ fontWeight: 500, fontSize: '14px' }}>{alert.title}</span>
                                        </div>
                                        <span className={`badge badge-${alert.severity === 'low' ? 'warning' : alert.severity}`}>{alert.severity}</span>
                                    </div>
                                    {alert.message && (
                                        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '8px', lineHeight: '1.4' }}>
                                            {alert.message}
                                        </p>
                                    )}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', gap: '12px' }}>
                                            <span>{modelName}</span>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={11} /> {getTimeSince(alert.created_at)}</span>
                                            <span style={{
                                                padding: '1px 8px', borderRadius: '10px', fontSize: '11px',
                                                background: alert.status === 'resolved' ? 'rgba(16,185,129,0.15)' : alert.status === 'acknowledged' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                                                color: alert.status === 'resolved' ? '#10b981' : alert.status === 'acknowledged' ? '#f59e0b' : '#ef4444',
                                            }}>{alert.status}</span>
                                        </div>
                                        {alert.status === 'active' && (
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <button
                                                    className="btn-secondary"
                                                    style={{ fontSize: '11px', padding: '4px 10px' }}
                                                    onClick={() => handleAcknowledge(alert.id)}
                                                >
                                                    Acknowledge
                                                </button>
                                                <button
                                                    className="btn-primary"
                                                    style={{ fontSize: '11px', padding: '4px 10px' }}
                                                    onClick={() => handleResolve(alert.id)}
                                                >
                                                    Resolve
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </div>
    )
}
