from fastapi import APIRouter, Query
from pydantic import BaseModel
from typing import Optional
from app.database import supabase

router = APIRouter()


class MetricCreate(BaseModel):
    model_id: str
    latency_p50: Optional[float] = None
    latency_p95: Optional[float] = None
    latency_p99: Optional[float] = None
    request_count: int = 0
    error_rate: float = 0
    throughput: float = 0
    cpu_utilization: float = 0
    memory_utilization: float = 0
    gpu_utilization: Optional[float] = None
    data_drift_score: Optional[float] = None
    prediction_drift_score: Optional[float] = None


@router.post("/", status_code=201)
async def ingest_metric(metric: MetricCreate):
    """Ingest a metric data point for a model."""
    result = supabase.table("model_metrics").insert(metric.model_dump()).execute()
    return result.data[0] if result.data else {}


@router.get("/{model_id}")
async def get_metrics(
    model_id: str,
    hours: int = Query(default=24, le=720),
    limit: int = Query(default=100, le=1000),
):
    """Get metrics history for a model."""
    result = (
        supabase.table("model_metrics")
        .select("*")
        .eq("model_id", model_id)
        .order("recorded_at", desc=True)
        .limit(limit)
        .execute()
    )
    return {"data": result.data, "count": len(result.data)}


@router.get("/{model_id}/latest")
async def get_latest_metrics(model_id: str):
    """Get the latest metric snapshot for a model."""
    result = (
        supabase.table("model_metrics")
        .select("*")
        .eq("model_id", model_id)
        .order("recorded_at", desc=True)
        .limit(1)
        .execute()
    )
    if not result.data:
        return None
    return result.data[0]
