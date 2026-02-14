"""
Dependencies router — model dependency graph management.
"""

from fastapi import APIRouter, HTTPException
from app.database import supabase
from app.schemas import DependencyCreate

router = APIRouter()


@router.get("/")
async def list_dependencies():
    """Get all model dependencies (edges in the dependency graph)."""
    result = supabase.table("model_dependencies").select(
        "*, source:models!model_dependencies_source_model_id_fkey(id, name, health_status), "
        "target:models!model_dependencies_target_model_id_fkey(id, name, health_status)"
    ).execute()
    return {"data": result.data, "count": len(result.data)}


@router.get("/model/{model_id}")
async def get_model_dependencies(model_id: str):
    """Get all dependencies for a specific model (both upstream and downstream)."""
    upstream = (
        supabase.table("model_dependencies")
        .select("*, source:models!model_dependencies_source_model_id_fkey(id, name, health_status)")
        .eq("target_model_id", model_id)
        .execute()
    )
    downstream = (
        supabase.table("model_dependencies")
        .select("*, target:models!model_dependencies_target_model_id_fkey(id, name, health_status)")
        .eq("source_model_id", model_id)
        .execute()
    )
    return {
        "upstream": upstream.data,
        "downstream": downstream.data,
    }


@router.post("/", status_code=201)
async def create_dependency(dep: DependencyCreate):
    """Create a dependency between two models."""
    if dep.source_model_id == dep.target_model_id:
        raise HTTPException(status_code=400, detail="A model cannot depend on itself")

    result = supabase.table("model_dependencies").insert(dep.model_dump()).execute()

    # Audit log
    supabase.table("audit_logs").insert({
        "entity_type": "dependency",
        "entity_id": result.data[0]["id"] if result.data else "unknown",
        "action": "dependency.created",
        "actor": "api",
        "details": {
            "source": dep.source_model_id,
            "target": dep.target_model_id,
            "type": dep.dependency_type.value,
        },
    }).execute()

    return result.data[0] if result.data else {}


@router.delete("/{dep_id}")
async def delete_dependency(dep_id: str):
    """Remove a dependency."""
    supabase.table("model_dependencies").delete().eq("id", dep_id).execute()
    return {"deleted": True}
