export type HealthStatus = 'healthy' | 'warning' | 'critical' | 'unknown'

export type LifecycleStage = 'experimental' | 'staging' | 'production' | 'shadow' | 'canary' | 'deprecated' | 'archived'

export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical'
export type AlertType = 'health' | 'drift' | 'performance' | 'bias' | 'lifecycle'
export type AlertStatus = 'active' | 'acknowledged' | 'resolved' | 'silenced'

export type ActionType = 'pause' | 'retrain' | 'rollback' | 'scale' | 'deprecate' | 'monitor'
export type RecommendationStatus = 'pending' | 'approved' | 'rejected' | 'executed' | 'expired'

export type DependencyType = 'data_flow' | 'feature_input' | 'ensemble' | 'pipeline' | 'fallback'

export interface Model {
    id: string
    name: string
    version: string
    framework: string
    description: string | null
    owner_team: string | null
    business_use_case: string | null
    deployment_environment: string
    sla_requirements: Record<string, unknown>
    health_status: HealthStatus
    lifecycle_stage: LifecycleStage
    business_criticality: number
    revenue_attribution: number
    tags: string[]
    metadata: Record<string, unknown>
    created_at: string
    updated_at: string
}

export interface ModelMetric {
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

export interface Alert {
    id: string
    model_id: string
    severity: AlertSeverity
    type: AlertType
    title: string
    message: string | null
    status: AlertStatus
    acknowledged_by: string | null
    resolved_at: string | null
    metadata: Record<string, unknown>
    created_at: string
    updated_at: string
}

export interface AuditLog {
    id: string
    entity_type: string
    entity_id: string | null
    action: string
    actor: string
    details: Record<string, unknown>
    previous_state: Record<string, unknown> | null
    new_state: Record<string, unknown> | null
    created_at: string
}

export interface ModelDependency {
    id: string
    source_model_id: string
    target_model_id: string
    dependency_type: DependencyType
    description: string | null
    created_at: string
}

export interface Recommendation {
    id: string
    model_id: string
    action_type: ActionType
    severity: AlertSeverity
    title: string
    reasoning: string
    evidence: unknown[]
    risk_if_ignored: string | null
    alternative_actions: unknown[]
    estimated_revenue_impact: number
    status: RecommendationStatus
    approved_by: string | null
    executed_at: string | null
    created_at: string
    updated_at: string
}
