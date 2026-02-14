from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List
from app.database import supabase

router = APIRouter()


class RecommendationCreate(BaseModel):
    model_id: str
    action_type: str
    severity: str = "medium"
    title: str
    reasoning: str
    evidence: list = []
    risk_if_ignored: Optional[str] = None
    alternative_actions: list = []
    estimated_revenue_impact: float = 0


class RecommendationAction(BaseModel):
    status: str  # approved, rejected, executed
    approved_by: Optional[str] = None


@router.get("/")
async def list_recommendations(
    status: Optional[str] = None,
    limit: int = Query(default=50, le=200),
):
    """List operational recommendations."""
    query = supabase.table("recommendations").select("*")
    if status:
        query = query.eq("status", status)
    result = query.order("created_at", desc=True).limit(limit).execute()
    return {"data": result.data, "count": len(result.data)}


@router.post("/", status_code=201)
async def create_recommendation(rec: RecommendationCreate):
    """Create a new operational recommendation."""
    result = supabase.table("recommendations").insert(rec.model_dump()).execute()
    return result.data[0] if result.data else {}


@router.patch("/{rec_id}")
async def update_recommendation(rec_id: str, action: RecommendationAction):
    """Approve, reject, or execute a recommendation."""
    update_data = action.model_dump(exclude_none=True)
    if action.status == "executed":
        from datetime import datetime
        update_data["executed_at"] = datetime.utcnow().isoformat()

    result = supabase.table("recommendations").update(update_data).eq("id", rec_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    # Audit log
    supabase.table("audit_logs").insert({
        "entity_type": "recommendation",
        "entity_id": rec_id,
        "action": f"decision.{action.status}",
        "actor": action.approved_by or "system",
        "details": {"action_type": result.data[0].get("action_type")},
    }).execute()

    return result.data[0]
