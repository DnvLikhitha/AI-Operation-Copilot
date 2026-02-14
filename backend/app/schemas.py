"""
Pydantic schemas for API request/response validation.
Separates data contract from router logic.
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum


# ── Enums ──────────────────────────────────────────────────────

class HealthStatus(str, Enum):
    healthy = "healthy"
    warning = "warning"
    critical = "critical"
    unknown = "unknown"


class LifecycleStage(str, Enum):
    experimental = "experimental"
    staging = "staging"
    production = "production"
    shadow = "shadow"
    canary = "canary"
    deprecated = "deprecated"
    archived = "archived"


class AlertSeverity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class AlertType(str, Enum):
    health = "health"
    drift = "drift"
    performance = "performance"
    bias = "bias"
    lifecycle = "lifecycle"


class AlertStatus(str, Enum):
    active = "active"
    acknowledged = "acknowledged"
    resolved = "resolved"
    silenced = "silenced"


class ActionType(str, Enum):
    pause = "pause"
    retrain = "retrain"
    rollback = "rollback"
    scale = "scale"
    deprecate = "deprecate"
    monitor = "monitor"


class RecommendationStatus(str, Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    executed = "executed"
    expired = "expired"


class DependencyType(str, Enum):
    data_flow = "data_flow"
    feature_input = "feature_input"
    ensemble = "ensemble"
    pipeline = "pipeline"
    fallback = "fallback"


# ── Model Schemas ──────────────────────────────────────────────

class ModelCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    version: str = "1.0.0"
    framework: str = "custom"
    description: Optional[str] = None
    owner_team: Optional[str] = None
    business_use_case: Optional[str] = None
    deployment_environment: str = "production"
    business_criticality: int = Field(default=5, ge=1, le=10)
    revenue_attribution: float = 0
    tags: List[str] = []
    metadata: dict = {}


class ModelUpdate(BaseModel):
    name: Optional[str] = None
    version: Optional[str] = None
    framework: Optional[str] = None
    description: Optional[str] = None
    owner_team: Optional[str] = None
    business_use_case: Optional[str] = None
    deployment_environment: Optional[str] = None
    health_status: Optional[HealthStatus] = None
    lifecycle_stage: Optional[LifecycleStage] = None
    business_criticality: Optional[int] = Field(default=None, ge=1, le=10)
    revenue_attribution: Optional[float] = None
    tags: Optional[List[str]] = None


class ModelResponse(BaseModel):
    id: str
    name: str
    version: str
    framework: str
    description: Optional[str]
    owner_team: Optional[str]
    business_use_case: Optional[str]
    deployment_environment: str
    health_status: str
    lifecycle_stage: str
    business_criticality: int
    revenue_attribution: float
    tags: List[str]
    metadata: dict
    sla_requirements: dict
    created_at: str
    updated_at: str


# ── Metric Schemas ─────────────────────────────────────────────

class MetricCreate(BaseModel):
    model_id: str
    latency_p50: Optional[float] = None
    latency_p95: Optional[float] = None
    latency_p99: Optional[float] = None
    request_count: int = 0
    error_rate: float = Field(default=0, ge=0, le=1)
    throughput: float = 0
    cpu_utilization: float = Field(default=0, ge=0, le=100)
    memory_utilization: float = Field(default=0, ge=0, le=100)
    gpu_utilization: Optional[float] = Field(default=None, ge=0, le=100)
    data_drift_score: Optional[float] = Field(default=None, ge=0, le=1)
    prediction_drift_score: Optional[float] = Field(default=None, ge=0, le=1)


class MetricsBatchCreate(BaseModel):
    """Ingest multiple metrics at once."""
    metrics: List[MetricCreate]


# ── Alert Schemas ──────────────────────────────────────────────

class AlertCreate(BaseModel):
    model_id: str
    severity: AlertSeverity = AlertSeverity.low
    type: AlertType = AlertType.health
    title: str
    message: Optional[str] = None
    metadata: dict = {}


class AlertUpdate(BaseModel):
    status: Optional[AlertStatus] = None
    acknowledged_by: Optional[str] = None


# ── Recommendation Schemas ─────────────────────────────────────

class RecommendationCreate(BaseModel):
    model_id: str
    action_type: ActionType
    severity: AlertSeverity = AlertSeverity.medium
    title: str
    reasoning: str
    evidence: List[dict] = []
    risk_if_ignored: Optional[str] = None
    alternative_actions: List[dict] = []
    estimated_revenue_impact: float = 0


class RecommendationAction(BaseModel):
    status: RecommendationStatus
    approved_by: Optional[str] = None


# ── Dependency Schemas ─────────────────────────────────────────

class DependencyCreate(BaseModel):
    source_model_id: str
    target_model_id: str
    dependency_type: DependencyType = DependencyType.data_flow
    description: Optional[str] = None


# ── Dashboard / Stats Schemas ──────────────────────────────────

class FleetStats(BaseModel):
    total_models: int = 0
    healthy: int = 0
    warning: int = 0
    critical: int = 0
    unknown: int = 0
    active_alerts: int = 0
    pending_recommendations: int = 0
    total_revenue_at_risk: float = 0
    fleet_health_pct: float = 0


class PaginatedResponse(BaseModel):
    data: List[Any]
    count: int
    total: Optional[int] = None
