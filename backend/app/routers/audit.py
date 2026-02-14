from fastapi import APIRouter, Query
from typing import Optional
from app.database import supabase

router = APIRouter()


@router.get("/")
async def list_audit_logs(
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    actor: Optional[str] = None,
    limit: int = Query(default=100, le=500),
    offset: int = 0,
):
    """List audit logs with optional filters."""
    query = supabase.table("audit_logs").select("*")

    if entity_type:
        query = query.eq("entity_type", entity_type)
    if action:
        query = query.ilike("action", f"%{action}%")
    if actor:
        query = query.ilike("actor", f"%{actor}%")

    result = query.order("created_at", desc=True).range(offset, offset + limit - 1).execute()
    return {"data": result.data, "count": len(result.data)}


@router.get("/{entity_type}/{entity_id}")
async def get_entity_audit_trail(entity_type: str, entity_id: str):
    """Get complete audit trail for a specific entity."""
    result = (
        supabase.table("audit_logs")
        .select("*")
        .eq("entity_type", entity_type)
        .eq("entity_id", entity_id)
        .order("created_at", desc=True)
        .execute()
    )
    return {"data": result.data, "count": len(result.data)}
