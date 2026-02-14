import { useEffect, useState } from 'react'
import {
    Search,
    Filter,
    RefreshCw,
    FileText,
    UserCheck,
    AlertTriangle,
    Settings,
    Zap,
    Clock,
    ChevronDown,
} from 'lucide-react'
import { audit as auditApi, type AuditLogData } from '../lib/api'

const actionIcons: Record<string, React.ElementType> = {
    create: Zap,
    update: Settings,
    delete: AlertTriangle,
    approve: UserCheck,
    reject: AlertTriangle,
    execute: Zap,
    deploy: Zap,
    acknowledge: UserCheck,
    resolve: UserCheck,
}

const actionColors: Record<string, string> = {
    create: 'var(--color-healthy)',
    update: 'var(--color-accent-primary)',
    delete: 'var(--color-critical)',
    approve: 'var(--color-healthy)',
    reject: 'var(--color-warning)',
    execute: 'var(--color-accent-primary)',
    deploy: 'var(--color-accent-primary)',
    acknowledge: 'var(--color-warning)',
    resolve: 'var(--color-healthy)',
}

export default function AuditLogs() {
    const [logs, setLogs] = useState<AuditLogData[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [filterEntity, setFilterEntity] = useState('')
    const [expandedId, setExpandedId] = useState<string | null>(null)

    async function fetchLogs() {
        setLoading(true)
        try {
            const result = await auditApi.list({
                entity_type: filterEntity || undefined,
                action: searchQuery || undefined,
                limit: 100,
            })
            setLogs(result.data)
        } catch (err) {
            console.error('Error fetching audit logs:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchLogs() }, [filterEntity])

    useEffect(() => {
        const timeout = setTimeout(() => { fetchLogs() }, 400)
        return () => clearTimeout(timeout)
    }, [searchQuery])

    const getTimeSince = (dateStr: string) => {
        const diff = Date.now() - new Date(dateStr).getTime()
        const mins = Math.floor(diff / 60000)
        if (mins < 1) return 'Just now'
        if (mins < 60) return `${mins}m ago`
        const hrs = Math.floor(mins / 60)
        if (hrs < 24) return `${hrs}h ago`
        return `${Math.floor(hrs / 24)}d ago`
    }

    const getActionKey = (action: string) => {
        const lower = action.toLowerCase()
        return Object.keys(actionIcons).find(k => lower.includes(k)) || 'update'
    }

    return (
        <div className="animate-fade-in">
            <div style={{ marginBottom: '28px' }}>
                <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FileText size={24} /> Audit Trail
                </h1>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '15px' }}>
                    Immutable record of all operational events and decisions
                </p>
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    background: 'var(--color-bg-card)', border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)', padding: '8px 14px', flex: '1', maxWidth: '360px',
                }}>
                    <Search size={16} color="var(--color-text-muted)" />
                    <input
                        type="text" placeholder="Search actions..."
                        value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--color-text-primary)', fontSize: '14px', width: '100%' }}
                    />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Filter size={14} color="var(--color-text-muted)" />
                    <select
                        value={filterEntity} onChange={(e) => setFilterEntity(e.target.value)}
                        style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '8px 14px', color: 'var(--color-text-primary)', fontSize: '14px' }}
                    >
                        <option value="">All Entities</option>
                        <option value="model">Models</option>
                        <option value="recommendation">Recommendations</option>
                        <option value="alert">Alerts</option>
                        <option value="dependency">Dependencies</option>
                    </select>
                </div>
            </div>

            {/* Loading */}
            {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
                    <RefreshCw size={28} style={{ color: 'var(--color-accent-primary)', animation: 'spin 1s linear infinite' }} />
                </div>
            ) : logs.length === 0 ? (
                <div className="glass-card" style={{ padding: '60px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                    <FileText size={40} style={{ marginBottom: '12px', opacity: 0.5 }} />
                    <p>No audit logs match your filters.</p>
                </div>
            ) : (
                /* Timeline */
                <div style={{ position: 'relative', paddingLeft: '32px' }}>
                    {/* Vertical Line */}
                    <div style={{
                        position: 'absolute', left: '11px', top: '8px', bottom: '8px',
                        width: '2px', background: 'var(--color-border)',
                    }} />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {logs.map((log) => {
                            const key = getActionKey(log.action)
                            const Icon = actionIcons[key]
                            const color = actionColors[key]
                            const isExpanded = expandedId === log.id

                            return (
                                <div key={log.id} style={{ position: 'relative' }}>
                                    {/* Timeline dot */}
                                    <div style={{
                                        position: 'absolute', left: '-27px', top: '18px',
                                        width: '12px', height: '12px', borderRadius: '50%',
                                        background: 'var(--color-bg-primary)', border: `2px solid ${color}`,
                                        zIndex: 2,
                                    }} />

                                    <div
                                        className="glass-card"
                                        style={{ padding: '16px 20px', cursor: 'pointer' }}
                                        onClick={() => setExpandedId(isExpanded ? null : log.id)}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{
                                                width: 34, height: 34, borderRadius: 'var(--radius-md)',
                                                background: `${color}15`, display: 'flex',
                                                alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                            }}>
                                                <Icon size={16} color={color} />
                                            </div>

                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '2px' }}>
                                                    {log.action}
                                                </div>
                                                <div style={{ display: 'flex', gap: '10px', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                                                    <span>{log.entity_type}/{log.entity_id.slice(0, 8)}</span>
                                                    <span>·</span>
                                                    <span>by {log.actor}</span>
                                                </div>
                                            </div>

                                            <span style={{
                                                fontSize: '11px', padding: '3px 10px', borderRadius: '12px',
                                                background: `${color}15`, color,
                                            }}>
                                                {log.entity_type}
                                            </span>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                                                <Clock size={12} />
                                                {getTimeSince(log.created_at)}
                                            </div>

                                            <ChevronDown
                                                size={16}
                                                color="var(--color-text-muted)"
                                                style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }}
                                            />
                                        </div>

                                        {isExpanded && Object.keys(log.details).length > 0 && (
                                            <div style={{
                                                marginTop: '14px', padding: '12px 14px',
                                                background: 'var(--color-bg-primary)', borderRadius: 'var(--radius-md)',
                                                border: '1px solid var(--color-border)', fontSize: '12px',
                                                fontFamily: 'monospace', whiteSpace: 'pre-wrap',
                                                color: 'var(--color-text-secondary)',
                                            }}>
                                                {JSON.stringify(log.details, null, 2)}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
