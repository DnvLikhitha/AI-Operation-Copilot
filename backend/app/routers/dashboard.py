"""
Dashboard router — fleet-level statistics and analytics endpoints.
"""

from fastapi import APIRouter
from app.services import get_fleet_stats, refresh_all_health_statuses, generate_recommendations

router = APIRouter()


@router.get("/stats")
async def fleet_stats():
    """Get fleet-level statistics: counts, health breakdown, revenue at risk."""
    stats = await get_fleet_stats()
    return stats


@router.post("/refresh-health")
async def refresh_health():
    """Recompute health status for all models based on latest metrics."""
    result = await refresh_all_health_statuses()
    return {"message": "Health statuses refreshed", **result}


@router.post("/generate-recommendations")
async def trigger_recommendations(model_id: str = None):
    """Run the recommendation engine across all models (or a specific one)."""
    recs = await generate_recommendations(model_id)
    return {"generated": len(recs), "recommendations": recs}
