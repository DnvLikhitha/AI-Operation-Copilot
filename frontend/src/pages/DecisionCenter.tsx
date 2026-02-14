import { useEffect, useState } from 'react'
import {
    RefreshCw,
    Play,
    RotateCcw,
    ArrowUpRight,
    TrendingUp,
    ChevronDown,
    ChevronUp,
    Shield,
    Eye,
    CheckCircle,
    XCircle,
    Clock,
    Zap,
} from 'lucide-react'
import { recommendations as recsApi, dashboard, type RecommendationData } from '../lib/api'

const actionIcons: Record<string, React.ElementType> = {
    retrain: RefreshCw,
    scale: ArrowUpRight,
    rollback: RotateCcw,
    pause: Play,
    deprecate: Shield,
    monitor: Eye,
}

const severityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }

export default function DecisionCenter() {
    const [recs, setRecs] = useState<RecommendationData[]>([])
    const [loading, setLoading] = useState(true)
    const [expandedId, setExpandedId] = useState<string | null>(null)
    const [filterStatus, setFilterStatus] = useState('all')
    const [generating, setGenerating] = useState(false)

    async function fetchRecs() {
        try {
            const result = await recsApi.list(filterStatus)
            const sorted = result.data.sort((a, b) => (severityOrder[a.severity] ?? 4) - (severityOrder[b.severity] ?? 4))
            setRecs(sorted)
        } catch (err) {
            console.error('Error fetching recommendations:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchRecs() }, [filterStatus])

    async function handleAction(id: string, status: string) {
        try {
            await recsApi.update(id, { status, approved_by: 'operator' })
            fetchRecs()
        } catch (err) {
            console.error('Error updating recommendation:', err)
        }
    }

    async function handleGenerate() {
        setGenerating(true)
        try {
            await dashboard.generateRecommendations()
            await fetchRecs()
        } finally {
            setGenerating(false)
        }
    }

    const formatRevenue = (val: number) => {
        if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`
        if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`
        return `$${val.toFixed(0)}`
    }

    const getTimeSince = (dateStr: string) => {
        const diff = Date.now() - new Date(dateStr).getTime()
        const mins = Math.floor(diff / 60000)
        if (mins < 60) return `${mins}m ago`
        const hrs = Math.floor(mins / 60)
        if (hrs < 24) return `${hrs}h ago`
        return `${Math.floor(hrs / 24)}d ago`
    }

    const statusColors: Record<string, string> = {
        pending: 'var(--color-warning)',
        approved: 'var(--color-healthy)',
        rejected: 'var(--color-text-muted)',
        executed: 'var(--color-accent-primary)',
        expired: 'var(--color-text-muted)',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>Decision Center</h1>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '15px' }}>
                        {recs.filter(r => r.status === 'pending').length} pending operational recommendations
                    </p>
                </div>
                <button
                    className="btn-primary"
                    onClick={handleGenerate}
                    disabled={generating}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                    <Zap size={16} />
                    {generating ? 'Analyzing...' : 'Run Analysis'}
                </button>
            </div>

            {/* Status Filters */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
                {['all', 'pending', 'approved', 'executed', 'rejected'].map((status) => (
                    <button
                        key={status}
                        onClick={() => setFilterStatus(status)}
                        style={{
                            padding: '6px 14px', fontSize: '13px', borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--color-border)', cursor: 'pointer',
                            background: filterStatus === status ? 'var(--color-accent-primary)' : 'var(--color-bg-card)',
                            color: filterStatus === status ? 'white' : 'var(--color-text-secondary)',
                            transition: 'all 0.15s ease',
                        }}
                    >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                ))}
            </div>

            {/* Recommendation Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {recs.length === 0 ? (
                    <div className="glass-card" style={{ padding: '60px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                        <CheckCircle size={40} style={{ marginBottom: '12px', opacity: 0.5 }} />
                        <p>No recommendations — fleet is operating normally.</p>
                    </div>
                ) : recs.map((rec) => {
                    const ActionIcon = actionIcons[rec.action_type] || TrendingUp
                    const isExpanded = expandedId === rec.id
                    return (
                        <div key={rec.id} className="glass-card" style={{ overflow: 'hidden' }}>
                            {/* Card Header */}
                            <div
                                style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '18px 22px', cursor: 'pointer' }}
                                onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                            >
                                <div style={{
                                    width: 40, height: 40, borderRadius: 'var(--radius-md)',
                                    background: `${statusColors[rec.severity] || 'var(--color-accent-primary)'}15`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}>
                                    <ActionIcon size={18} color={statusColors[rec.severity] || 'var(--color-accent-primary)'} />
                                </div>

                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '3px' }}>{rec.title}</div>
                                    <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                                        <span>{rec.action_type}</span>
                                        <span>·</span>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Clock size={11} /> {getTimeSince(rec.created_at)}
                                        </span>
                                    </div>
                                </div>

                                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-warning)' }}>
                                    {formatRevenue(rec.estimated_revenue_impact)} impact
                                </span>

                                <span className={`badge badge-${rec.severity === 'critical' ? 'critical' : rec.severity === 'high' ? 'warning' : 'default'}`}>
                                    {rec.severity}
                                </span>

                                <span style={{
                                    fontSize: '12px', padding: '3px 10px', borderRadius: '12px',
                                    background: `${statusColors[rec.status]}20`, color: statusColors[rec.status],
                                }}>
                                    {rec.status}
                                </span>

                                {isExpanded ? <ChevronUp size={18} color="var(--color-text-muted)" /> : <ChevronDown size={18} color="var(--color-text-muted)" />}
                            </div>

                            {/* Expanded Details */}
                            {isExpanded && (
                                <div style={{ padding: '0 22px 22px', borderTop: '1px solid var(--color-border)', paddingTop: '18px' }}>
                                    <div style={{ marginBottom: '16px' }}>
                                        <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>REASONING</h4>
                                        <p style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--color-text-primary)' }}>{rec.reasoning}</p>
                                    </div>

                                    {rec.evidence.length > 0 && (
                                        <div style={{ marginBottom: '16px' }}>
                                            <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>EVIDENCE</h4>
                                            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                                                    <thead>
                                                        <tr style={{ background: 'var(--color-bg-primary)' }}>
                                                            {Object.keys(rec.evidence[0]).map((key) => (
                                                                <th key={key} style={{ padding: '8px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--color-text-secondary)' }}>{key}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {rec.evidence.map((row, i) => (
                                                            <tr key={i} style={{ borderTop: '1px solid var(--color-border)' }}>
                                                                {Object.values(row).map((val, j) => (
                                                                    <td key={j} style={{ padding: '8px 14px', color: 'var(--color-text-primary)' }}>{String(val)}</td>
                                                                ))}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}

                                    {rec.risk_if_ignored && (
                                        <div style={{
                                            marginBottom: '16px', padding: '12px 16px',
                                            background: 'rgba(239, 68, 68, 0.08)', borderRadius: 'var(--radius-md)',
                                            border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '13px', color: 'var(--color-critical)',
                                        }}>
                                            <strong>Risk if ignored:</strong> {rec.risk_if_ignored}
                                        </div>
                                    )}

                                    {/* Action Buttons */}
                                    {rec.status === 'pending' && (
                                        <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
                                            <button className="btn-primary" onClick={() => handleAction(rec.id, 'approved')} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <CheckCircle size={14} /> Approve
                                            </button>
                                            <button className="btn-secondary" onClick={() => handleAction(rec.id, 'executed')} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Play size={14} /> Execute Now
                                            </button>
                                            <button onClick={() => handleAction(rec.id, 'rejected')} style={{
                                                display: 'flex', alignItems: 'center', gap: '6px',
                                                padding: '8px 16px', fontSize: '13px', borderRadius: 'var(--radius-md)',
                                                border: '1px solid var(--color-border)', background: 'transparent',
                                                color: 'var(--color-text-secondary)', cursor: 'pointer',
                                            }}>
                                                <XCircle size={14} /> Reject
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
