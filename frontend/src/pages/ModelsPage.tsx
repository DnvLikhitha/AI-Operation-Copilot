import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Search,
    Plus,
    X,
    Box,
    Activity,
    AlertTriangle,
    RefreshCw,
} from 'lucide-react'
import { models as modelsApi, type ModelData } from '../lib/api'

export default function ModelsPage() {
    const navigate = useNavigate()
    const [models, setModels] = useState<ModelData[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [filterHealth, setFilterHealth] = useState<string>('all')
    const [filterStage, setFilterStage] = useState<string>('all')
    const [showAddModal, setShowAddModal] = useState(false)
    const [newModel, setNewModel] = useState({ name: '', framework: 'pytorch', version: '1.0.0', description: '', owner_team: '', business_use_case: '' })

    async function fetchModels() {
        setLoading(true)
        try {
            const result = await modelsApi.list({
                health_status: filterHealth,
                lifecycle_stage: filterStage,
                search: searchQuery || undefined,
            })
            setModels(result.data)
        } catch (err) {
            console.error('Error fetching models:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchModels() }, [filterHealth, filterStage])

    useEffect(() => {
        const timeout = setTimeout(() => { fetchModels() }, 300)
        return () => clearTimeout(timeout)
    }, [searchQuery])

    async function handleAddModel() {
        try {
            await modelsApi.create(newModel)
            setShowAddModal(false)
            setNewModel({ name: '', framework: 'pytorch', version: '1.0.0', description: '', owner_team: '', business_use_case: '' })
            fetchModels()
        } catch (err) {
            console.error('Error creating model:', err)
        }
    }

    const healthIcon = (status: string) => {
        switch (status) {
            case 'healthy': return <Activity size={14} color="var(--color-healthy)" />
            case 'warning': return <AlertTriangle size={14} color="var(--color-warning)" />
            case 'critical': return <AlertTriangle size={14} color="var(--color-critical)" />
            default: return <Box size={14} color="var(--color-text-muted)" />
        }
    }

    const formatRevenue = (val: number) => {
        if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`
        if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`
        return val > 0 ? `$${val}` : '—'
    }

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>Model Registry</h1>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '15px' }}>
                        {models.length} models registered across your fleet
                    </p>
                </div>
                <button className="btn-primary" onClick={() => setShowAddModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Plus size={16} /> Register Model
                </button>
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
                        type="text" placeholder="Search models..."
                        value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--color-text-primary)', fontSize: '14px', width: '100%' }}
                    />
                </div>
                <select
                    value={filterHealth} onChange={(e) => setFilterHealth(e.target.value)}
                    style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '8px 14px', color: 'var(--color-text-primary)', fontSize: '14px' }}
                >
                    <option value="all">All Health</option>
                    <option value="healthy">Healthy</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                </select>
                <select
                    value={filterStage} onChange={(e) => setFilterStage(e.target.value)}
                    style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '8px 14px', color: 'var(--color-text-primary)', fontSize: '14px' }}
                >
                    <option value="all">All Stages</option>
                    <option value="production">Production</option>
                    <option value="staging">Staging</option>
                    <option value="deprecated">Deprecated</option>
                    <option value="archived">Archived</option>
                </select>
            </div>

            {/* Loading */}
            {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
                    <RefreshCw size={28} style={{ color: 'var(--color-accent-primary)', animation: 'spin 1s linear infinite' }} />
                </div>
            ) : (
                /* Model Cards Grid */
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                    {models.map((model) => (
                        <div
                            key={model.id}
                            className="glass-card"
                            style={{ padding: '20px', cursor: 'pointer', transition: 'all 0.2s ease' }}
                            onClick={() => navigate(`/models/${model.id}`)}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                <div>
                                    <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        {healthIcon(model.health_status)}
                                        {model.name}
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                                        v{model.version} · {model.framework}
                                    </div>
                                </div>
                                <span className={`badge badge-${model.health_status === 'healthy' ? 'healthy' : model.health_status === 'warning' ? 'warning' : model.health_status === 'critical' ? 'critical' : 'default'}`}>
                                    {model.health_status}
                                </span>
                            </div>

                            {model.description && (
                                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '12px', lineHeight: '1.4' }}>
                                    {model.description.length > 100 ? model.description.slice(0, 100) + '...' : model.description}
                                </p>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                                <span>{model.owner_team || 'Unassigned'}</span>
                                <span>{model.lifecycle_stage}</span>
                                <span>{formatRevenue(model.revenue_attribution)}</span>
                            </div>

                            {model.tags.length > 0 && (
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                                    {model.tags.slice(0, 3).map((tag) => (
                                        <span key={tag} style={{
                                            fontSize: '11px', padding: '2px 8px',
                                            background: 'var(--color-bg-primary)', border: '1px solid var(--color-border)',
                                            borderRadius: '12px', color: 'var(--color-text-secondary)',
                                        }}>
                                            {tag}
                                        </span>
                                    ))}
                                    {model.tags.length > 3 && (
                                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>+{model.tags.length - 3}</span>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Add Model Modal */}
            {showAddModal && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', zIndex: 100,
                }} onClick={() => setShowAddModal(false)}>
                    <div className="glass-card" style={{ padding: '32px', width: '480px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Register New Model</h2>
                            <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
                                <X size={20} />
                            </button>
                        </div>

                        {[
                            { label: 'Model Name', key: 'name', required: true },
                            { label: 'Version', key: 'version' },
                            { label: 'Description', key: 'description' },
                            { label: 'Owner Team', key: 'owner_team' },
                            { label: 'Business Use Case', key: 'business_use_case' },
                        ].map((field) => (
                            <div key={field.key} style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                                    {field.label} {field.required && <span style={{ color: 'var(--color-critical)' }}>*</span>}
                                </label>
                                <input
                                    type="text"
                                    value={(newModel as Record<string, string>)[field.key]}
                                    onChange={(e) => setNewModel({ ...newModel, [field.key]: e.target.value })}
                                    style={{
                                        width: '100%', padding: '10px 14px', background: 'var(--color-bg-primary)',
                                        border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
                                        color: 'var(--color-text-primary)', fontSize: '14px', outline: 'none',
                                    }}
                                />
                            </div>
                        ))}

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>Framework</label>
                            <select
                                value={newModel.framework}
                                onChange={(e) => setNewModel({ ...newModel, framework: e.target.value })}
                                style={{
                                    width: '100%', padding: '10px 14px', background: 'var(--color-bg-primary)',
                                    border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
                                    color: 'var(--color-text-primary)', fontSize: '14px',
                                }}
                            >
                                {['pytorch', 'tensorflow', 'scikit-learn', 'xgboost', 'huggingface', 'custom'].map((fw) => (
                                    <option key={fw} value={fw}>{fw}</option>
                                ))}
                            </select>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                            <button className="btn-secondary" onClick={() => setShowAddModal(false)} style={{ flex: 1 }}>Cancel</button>
                            <button className="btn-primary" onClick={handleAddModel} disabled={!newModel.name} style={{ flex: 1 }}>Register Model</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
