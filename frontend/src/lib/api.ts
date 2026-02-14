/**
 * API client — all backend requests go through the Vite proxy at /api.
 * Provides typed fetch wrappers for each endpoint.
 */

const BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
        headers: { 'Content-Type': 'application/json', ...options?.headers },
        ...options,
    })
    if (!res.ok) {
        const error = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(error.detail || `API error: ${res.status}`)
    }
    return res.json()
}

// ── Dashboard ─────────────────────────────────────────────────

export interface FleetStats {
    total_models: number
    healthy: number
    warning: number
    critical: number
    unknown: number
    active_alerts: number
    pending_recommendations: number
    total_revenue_at_risk: number
    fleet_health_pct: number
}

export const dashboard = {
    stats: () => request<FleetStats>('/dashboard/stats'),
    refreshHealth: () => request<{ message: string; updated: number }>('/dashboard/refresh-health', { method: 'POST' }),
    generateRecommendations: (modelId?: string) =>
        request<{ generated: number }>(`/dashboard/generate-recommendations${modelId ? `?model_id=${modelId}` : ''}`, { method: 'POST' }),
}

// ── Models ────────────────────────────────────────────────────

export interface ModelData {
    id: string
    name: string
    version: string
    framework: string
    description: string | null
    owner_team: string | null
    business_use_case: string | null
    deployment_environment: string
    health_status: string
    lifecycle_stage: string
    business_criticality: number
    revenue_attribution: number
    tags: string[]
    metadata: Record<string, unknown>
    sla_requirements: Record<string, unknown>
    created_at: string
    updated_at: string
}

export interface ListResponse<T> {
    data: T[]
    count: number
}

export const models = {
    list: (params?: { health_status?: string; lifecycle_stage?: string; framework?: string; search?: string; limit?: number; offset?: number }) => {
        const qs = new URLSearchParams()
        if (params) {
            Object.entries(params).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v))
            })
        }
        const q = qs.toString()
        return request<ListResponse<ModelData>>(`/models${q ? `?${q}` : ''}`)
    },
    get: (id: string) => request<ModelData>(`/models/${id}`),
    create: (data: Partial<ModelData>) => request<ModelData>('/models', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<ModelData>) => request<ModelData>(`/models/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<{ deleted: boolean }>(`/models/${id}`, { method: 'DELETE' }),
}

// ── Metrics ───────────────────────────────────────────────────

export interface MetricData {
    id: string
    model_id: string
    latency_p50: number | null
    latency_p95: number | null
    latency_p99: number | null
    request_count: number
    error_rate: number
    throughput: number
    cpu_utilization: number
    memory_utilization: number
    gpu_utilization: number | null
    data_drift_score: number | null
    prediction_drift_score: number | null
    recorded_at: string
}

export const metrics = {
    history: (modelId: string, hours = 24) => request<ListResponse<MetricData>>(`/metrics/${modelId}?hours=${hours}`),
    latest: (modelId: string) => request<MetricData | null>(`/metrics/${modelId}/latest`),
}

// ── Alerts ────────────────────────────────────────────────────

export interface AlertData {
    id: string
    model_id: string
    severity: string
    type: string
    title: string
    message: string | null
    status: string
    acknowledged_by: string | null
    resolved_at: string | null
    metadata: Record<string, unknown>
    created_at: string
    updated_at: string
}

export const alerts = {
    list: (params?: { status?: string; severity?: string; limit?: number }) => {
        const qs = new URLSearchParams()
        if (params) {
            Object.entries(params).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
            })
        }
        const q = qs.toString()
        return request<ListResponse<AlertData>>(`/alerts${q ? `?${q}` : ''}`)
    },
    create: (data: Partial<AlertData>) => request<AlertData>('/alerts', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: { status?: string; acknowledged_by?: string }) =>
        request<AlertData>(`/alerts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
}

// ── Recommendations ───────────────────────────────────────────

export interface RecommendationData {
    id: string
    model_id: string
    action_type: string
    severity: string
    title: string
    reasoning: string
    evidence: Array<Record<string, string>>
    risk_if_ignored: string | null
    alternative_actions: Array<Record<string, string>>
    estimated_revenue_impact: number
    status: string
    approved_by: string | null
    executed_at: string | null
    created_at: string
}

export const recommendations = {
    list: (status?: string) => {
        const q = status && status !== 'all' ? `?status=${status}` : ''
        return request<ListResponse<RecommendationData>>(`/recommendations${q}`)
    },
    update: (id: string, data: { status: string; approved_by?: string }) =>
        request<RecommendationData>(`/recommendations/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
}

// ── Dependencies ──────────────────────────────────────────────

export interface DependencyData {
    id: string
    source_model_id: string
    target_model_id: string
    dependency_type: string
    description: string | null
    source?: { id: string; name: string; health_status: string }
    target?: { id: string; name: string; health_status: string }
}

export const dependencies = {
    list: () => request<ListResponse<DependencyData>>('/dependencies'),
    forModel: (modelId: string) =>
        request<{ upstream: DependencyData[]; downstream: DependencyData[] }>(`/dependencies/model/${modelId}`),
}

// ── Audit Logs ────────────────────────────────────────────────

export interface AuditLogData {
    id: string
    entity_type: string
    entity_id: string
    action: string
    actor: string
    details: Record<string, unknown>
    created_at: string
}

export const audit = {
    list: (params?: { entity_type?: string; action?: string; actor?: string; limit?: number; offset?: number }) => {
        const qs = new URLSearchParams()
        if (params) {
            Object.entries(params).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
            })
        }
        const q = qs.toString()
        return request<ListResponse<AuditLogData>>(`/audit${q ? `?${q}` : ''}`)
    },
    trail: (entityType: string, entityId: string) =>
        request<ListResponse<AuditLogData>>(`/audit/${entityType}/${entityId}`),
}
