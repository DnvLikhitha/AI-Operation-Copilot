import { useEffect, useState } from 'react'
import {
    RefreshCw,
    Cpu,
    Gauge,
    MemoryStick,
    Activity,
    AlertTriangle,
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
import { models as modelsApi, metrics as metricsApi, type ModelData, type MetricData } from '../lib/api'

const tooltipStyle = {
    background: 'var(--color-bg-elevated)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--color-text-primary)',
}

export default function HealthMonitor() {
    const [allModels, setAllModels] = useState<ModelData[]>([])
    const [selectedModelId, setSelectedModelId] = useState<string>('')
    const [metricsData, setMetricsData] = useState<MetricData[]>([])
    const [latestMetric, setLatestMetric] = useState<MetricData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        modelsApi.list({ limit: 100 }).then(res => {
            setAllModels(res.data)
            if (res.data.length > 0) setSelectedModelId(res.data[0].id)
        }).finally(() => setLoading(false))
    }, [])

    useEffect(() => {
        if (!selectedModelId) return
        setLoading(true)
        Promise.all([
            metricsApi.history(selectedModelId, 24),
            metricsApi.latest(selectedModelId),
        ]).then(([history, latest]) => {
            setMetricsData(history.data)
            setLatestMetric(latest)
        }).catch(err => console.error('Error fetching metrics:', err))
            .finally(() => setLoading(false))
    }, [selectedModelId])

    const selectedModel = allModels.find(m => m.id === selectedModelId)

    const chartData = metricsData.map(m => ({
        time: new Date(m.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        latency_p50: m.latency_p50,
        latency_p95: m.latency_p95,
        latency_p99: m.latency_p99,
        error_rate: m.error_rate,
        throughput: m.throughput,
        cpu: m.cpu_utilization,
        memory: m.memory_utilization,
        gpu: m.gpu_utilization,
        drift: m.data_drift_score,
    }))

    const healthColor = selectedModel?.health_status === 'healthy' ? '#10b981' : selectedModel?.health_status === 'warning' ? '#f59e0b' : '#ef4444'

    const gaugeCards = latestMetric ? [
        { label: 'Latency p95', value: `${latestMetric.latency_p95?.toFixed(0) || '—'}ms`, icon: Gauge, color: (latestMetric.latency_p95 || 0) > 500 ? 'var(--color-warning)' : 'var(--color-healthy)' },
        { label: 'Error Rate', value: `${((latestMetric.error_rate || 0) * 100).toFixed(2)}%`, icon: AlertTriangle, color: (latestMetric.error_rate || 0) > 0.05 ? 'var(--color-critical)' : 'var(--color-healthy)' },
        { label: 'Throughput', value: `${latestMetric.throughput?.toFixed(0) || '—'} req/s`, icon: Activity, color: 'var(--color-accent-primary)' },
        { label: 'CPU', value: `${latestMetric.cpu_utilization?.toFixed(0) || '—'}%`, icon: Cpu, color: (latestMetric.cpu_utilization || 0) > 80 ? 'var(--color-warning)' : 'var(--color-healthy)' },
        { label: 'Memory', value: `${latestMetric.memory_utilization?.toFixed(0) || '—'}%`, icon: MemoryStick, color: (latestMetric.memory_utilization || 0) > 85 ? 'var(--color-warning)' : 'var(--color-healthy)' },
        { label: 'Data Drift', value: latestMetric.data_drift_score?.toFixed(3) || '—', icon: Activity, color: (latestMetric.data_drift_score || 0) > 0.2 ? 'var(--color-critical)' : 'var(--color-healthy)' },
    ] : []

    return (
        <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>Health Monitor</h1>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '15px' }}>
                        Real-time performance metrics and health indicators
                    </p>
                </div>
                <select
                    value={selectedModelId}
                    onChange={(e) => setSelectedModelId(e.target.value)}
                    style={{
                        background: 'var(--color-bg-card)', border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)', padding: '10px 16px',
                        color: 'var(--color-text-primary)', fontSize: '14px', minWidth: '240px',
                    }}
                >
                    {allModels.map(m => (
                        <option key={m.id} value={m.id}>{m.name} (v{m.version})</option>
                    ))}
                </select>
            </div>

            {/* Model Health Banner */}
            {selectedModel && (
                <div className="glass-card" style={{
                    padding: '16px 22px', marginBottom: '20px',
                    borderLeft: `4px solid ${healthColor}`,
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: healthColor }} />
                        <span style={{ fontSize: '16px', fontWeight: 600 }}>{selectedModel.name}</span>
                        <span className={`badge badge-${selectedModel.health_status}`}>{selectedModel.health_status}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
                        {selectedModel.framework} · v{selectedModel.version} · {selectedModel.lifecycle_stage}
                    </div>
                </div>
            )}

            {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
                    <RefreshCw size={28} style={{ color: 'var(--color-accent-primary)', animation: 'spin 1s linear infinite' }} />
                </div>
            ) : (
                <>
                    {/* Gauge Cards */}
                    {gaugeCards.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '14px', marginBottom: '24px' }}>
                            {gaugeCards.map(card => (
                                <div key={card.label} className="glass-card" style={{ padding: '18px', textAlign: 'center' }}>
                                    <card.icon size={20} color={card.color} style={{ marginBottom: '10px' }} />
                                    <div style={{ fontSize: '20px', fontWeight: 700, color: card.color, marginBottom: '4px' }}>{card.value}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{card.label}</div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Charts */}
                    {chartData.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            {/* Latency Chart */}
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
                                        <Line type="monotone" dataKey="latency_p99" stroke="#ef4444" strokeWidth={2} dot={false} name="p99" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Error Rate Chart */}
                            <div className="glass-card" style={{ padding: '24px' }}>
                                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Error Rate</h3>
                                <ResponsiveContainer width="100%" height={220}>
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id="errGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={11} />
                                        <YAxis stroke="var(--color-text-muted)" fontSize={11} tickFormatter={(v: string | number) => `${(Number(v) * 100).toFixed(1)}%`} />
                                        <Tooltip contentStyle={tooltipStyle} formatter={(v: string | number | undefined) => `${(Number(v ?? 0) * 100).toFixed(2)}%`} />
                                        <Area type="monotone" dataKey="error_rate" stroke="#ef4444" fill="url(#errGrad)" strokeWidth={2} name="Error Rate" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Resource Utilization */}
                            <div className="glass-card" style={{ padding: '24px' }}>
                                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Resource Utilization</h3>
                                <ResponsiveContainer width="100%" height={220}>
                                    <LineChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={11} />
                                        <YAxis stroke="var(--color-text-muted)" fontSize={11} domain={[0, 100]} />
                                        <Tooltip contentStyle={tooltipStyle} formatter={(v: string | number | undefined) => `${Number(v ?? 0).toFixed(1)}%`} />
                                        <Line type="monotone" dataKey="cpu" stroke="#8b5cf6" strokeWidth={2} dot={false} name="CPU" />
                                        <Line type="monotone" dataKey="memory" stroke="#06b6d4" strokeWidth={2} dot={false} name="Memory" />
                                        <Line type="monotone" dataKey="gpu" stroke="#eab308" strokeWidth={2} dot={false} name="GPU" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Data Drift */}
                            <div className="glass-card" style={{ padding: '24px' }}>
                                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Data Drift Score</h3>
                                <ResponsiveContainer width="100%" height={220}>
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id="driftGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="time" stroke="var(--color-text-muted)" fontSize={11} />
                                        <YAxis stroke="var(--color-text-muted)" fontSize={11} />
                                        <Tooltip contentStyle={tooltipStyle} />
                                        <Area type="monotone" dataKey="drift" stroke="#8b5cf6" fill="url(#driftGrad)" strokeWidth={2} name="Drift Score" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    ) : (
                        <div className="glass-card" style={{ padding: '60px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                            <Activity size={40} style={{ marginBottom: '12px', opacity: 0.5 }} />
                            <p>No metrics data available for this model yet.</p>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
