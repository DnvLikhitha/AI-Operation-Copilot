from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
from app.database import supabase

router = APIRouter()


class AlertCreate(BaseModel):
    model_id: str
    severity: str = "low"
    type: str = "health"
    title: str
    message: Optional[str] = None
    metadata: dict = {}


class AlertUpdate(BaseModel):
    status: Optional[str] = None
    acknowledged_by: Optional[str] = None


@router.get("/")
async def list_alerts(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    limit: int = Query(default=50, le=200),
):
    """List alerts with optional status/severity filter."""
    query = supabase.table("alerts").select("*")
    if status:
        query = query.eq("status", status)
    if severity:
        query = query.eq("severity", severity)
    result = query.order("created_at", desc=True).limit(limit).execute()
    return {"data": result.data, "count": len(result.data)}


@router.post("/", status_code=201)
async def create_alert(alert: AlertCreate):
    """Create a new alert."""
    result = supabase.table("alerts").insert(alert.model_dump()).execute()
    return result.data[0] if result.data else {}


@router.patch("/{alert_id}")
async def update_alert(alert_id: str, updates: AlertUpdate):
    """Acknowledge or resolve an alert."""
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    if updates.status == "resolved":
        from datetime import datetime
        update_data["resolved_at"] = datetime.utcnow().isoformat()

    result = supabase.table("alerts").update(update_data).eq("id", alert_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Alert not found")
    return result.data[0]
