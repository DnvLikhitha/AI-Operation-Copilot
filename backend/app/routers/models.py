from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.database import supabase

router = APIRouter()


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
    health_status: Optional[str] = None
    lifecycle_stage: Optional[str] = None
    business_criticality: Optional[int] = None
    revenue_attribution: Optional[float] = None
    tags: Optional[List[str]] = None


@router.get("/")
async def list_models(
    health_status: Optional[str] = None,
    lifecycle_stage: Optional[str] = None,
    framework: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = Query(default=50, le=200),
    offset: int = 0,
):
    """List all registered models with optional filters."""
    query = supabase.table("models").select("*")

    if health_status:
        query = query.eq("health_status", health_status)
    if lifecycle_stage:
        query = query.eq("lifecycle_stage", lifecycle_stage)
    if framework:
        query = query.eq("framework", framework)
    if search:
        query = query.ilike("name", f"%{search}%")

    result = query.order("updated_at", desc=True).range(offset, offset + limit - 1).execute()
    return {"data": result.data, "count": len(result.data)}


@router.get("/{model_id}")
async def get_model(model_id: str):
    """Get a single model by ID."""
    result = supabase.table("models").select("*").eq("id", model_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Model not found")
    return result.data[0]


@router.post("/", status_code=201)
async def create_model(model: ModelCreate):
    """Register a new model."""
    result = supabase.table("models").insert(model.model_dump()).execute()
    
    # Audit log
    if result.data:
        supabase.table("audit_logs").insert({
            "entity_type": "model",
            "entity_id": result.data[0]["id"],
            "action": "model.created",
            "actor": "api",
            "details": {"model_name": model.name, "framework": model.framework},
        }).execute()
    
    return result.data[0] if result.data else {}


@router.patch("/{model_id}")
async def update_model(model_id: str, updates: ModelUpdate):
    """Update an existing model."""
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = supabase.table("models").update(update_data).eq("id", model_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Model not found")

    # Audit log
    supabase.table("audit_logs").insert({
        "entity_type": "model",
        "entity_id": model_id,
        "action": "model.updated",
        "actor": "api",
        "details": {"changes": list(update_data.keys())},
    }).execute()

    return result.data[0]


@router.delete("/{model_id}")
async def delete_model(model_id: str):
    """Delete a model."""
    result = supabase.table("models").delete().eq("id", model_id).execute()

    # Audit log
    supabase.table("audit_logs").insert({
        "entity_type": "model",
        "entity_id": model_id,
        "action": "model.deleted",
        "actor": "api",
    }).execute()

    return {"deleted": True}
