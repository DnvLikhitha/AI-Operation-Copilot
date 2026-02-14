import { useEffect, useState, useCallback } from 'react'
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    type Node,
    type Edge,
    type NodeTypes,
    Handle,
    Position,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { RefreshCw, GitBranch } from 'lucide-react'
import { dependencies as depsApi, models as modelsApi, type ModelData, type DependencyData } from '../lib/api'

function ModelNode({ data }: { data: { label: string; health: string; framework: string } }) {
    const healthColors: Record<string, string> = {
        healthy: '#10b981',
        warning: '#f59e0b',
        critical: '#ef4444',
        unknown: '#6b7280',
    }
    const color = healthColors[data.health] || healthColors.unknown

    return (
        <div style={{
            padding: '14px 20px',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--color-bg-card)',
            border: `2px solid ${color}`,
            boxShadow: `0 0 20px ${color}25`,
            minWidth: '180px',
            textAlign: 'center',
        }}>
            <Handle type="target" position={Position.Top} style={{ background: color }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', marginBottom: '6px' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)' }}>{data.label}</span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{data.framework} · {data.health}</div>
            <Handle type="source" position={Position.Bottom} style={{ background: color }} />
        </div>
    )
}

const nodeTypes: NodeTypes = { model: ModelNode }

export default function TopologyMap() {
    const [nodes, setNodes] = useState<Node[]>([])
    const [edges, setEdges] = useState<Edge[]>([])
    const [loading, setLoading] = useState(true)

    const buildGraph = useCallback(async () => {
        try {
            const [modelsRes, depsRes] = await Promise.all([
                modelsApi.list({ limit: 100 }),
                depsApi.list(),
            ])

            const allModels: ModelData[] = modelsRes.data
            const allDeps: DependencyData[] = depsRes.data

            // Build a set of model IDs involved in dependencies
            const depModelIds = new Set<string>()
            allDeps.forEach(d => { depModelIds.add(d.source_model_id); depModelIds.add(d.target_model_id) })

            // Include all models (deps + standalone)
            const modelMap = new Map(allModels.map(m => [m.id, m]))

            // Position nodes in a grid
            const modelIds = [...new Set([...depModelIds, ...allModels.map(m => m.id)])]
            const cols = Math.max(3, Math.ceil(Math.sqrt(modelIds.length)))

            const graphNodes: Node[] = modelIds.map((id, i) => {
                const m = modelMap.get(id)
                return {
                    id,
                    type: 'model',
                    position: {
                        x: (i % cols) * 280 + 60,
                        y: Math.floor(i / cols) * 160 + 60,
                    },
                    data: {
                        label: m?.name || id.slice(0, 8),
                        health: m?.health_status || 'unknown',
                        framework: m?.framework || 'unknown',
                    },
                }
            })

            const graphEdges: Edge[] = allDeps.map(d => ({
                id: d.id,
                source: d.source_model_id,
                target: d.target_model_id,
                label: d.dependency_type,
                animated: true,
                style: { stroke: 'var(--color-accent-primary)', strokeWidth: 2 },
                labelStyle: { fill: 'var(--color-text-muted)', fontSize: 10 },
            }))

            setNodes(graphNodes)
            setEdges(graphEdges)
        } catch (err) {
            console.error('Error building topology:', err)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => { buildGraph() }, [buildGraph])

    if (loading) {
        return (
            <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <RefreshCw size={32} style={{ color: 'var(--color-accent-primary)', animation: 'spin 1s linear infinite' }} />
            </div>
        )
    }

    return (
        <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <GitBranch size={24} /> Model Topology
                    </h1>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '15px' }}>
                        {nodes.length} models · {edges.length} dependency edges
                    </p>
                </div>
            </div>

            <div className="glass-card" style={{ height: '640px', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    nodeTypes={nodeTypes}
                    fitView
                    proOptions={{ hideAttribution: true }}
                    style={{ background: 'var(--color-bg-primary)' }}
                >
                    <Background color="rgba(255,255,255,0.03)" gap={24} />
                    <Controls style={{ background: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }} />
                    <MiniMap
                        style={{ background: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}
                        nodeColor={(node: { data?: Record<string, unknown> }) => {
                            const h = String(node.data?.health || 'unknown')
                            return h === 'healthy' ? '#10b981' : h === 'warning' ? '#f59e0b' : h === 'critical' ? '#ef4444' : '#6b7280'
                        }}
                    />
                </ReactFlow>
            </div>
        </div>
    )
}
