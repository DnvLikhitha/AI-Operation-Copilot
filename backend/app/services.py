"""
Service layer — business logic for health computation, fleet stats, and recommendations.
Keeps routers thin and logic testable.
"""

from app.database import supabase
from app.schemas import HealthStatus
from typing import Optional
import logging

logger = logging.getLogger(__name__)


# ── Fleet Statistics ───────────────────────────────────────────

async def get_fleet_stats() -> dict:
    """Compute real-time fleet-level statistics from Supabase."""
    try:
        models_res = supabase.table("models").select("id, health_status, revenue_attribution").execute()
        alerts_res = supabase.table("alerts").select("id").eq("status", "active").execute()
        recs_res = supabase.table("recommendations").select("id, estimated_revenue_impact").eq("status", "pending").execute()

        models = models_res.data or []
        active_alerts = alerts_res.data or []
        pending_recs = recs_res.data or []

        healthy = sum(1 for m in models if m["health_status"] == "healthy")
        warning = sum(1 for m in models if m["health_status"] == "warning")
        critical = sum(1 for m in models if m["health_status"] == "critical")
        unknown = sum(1 for m in models if m["health_status"] == "unknown")
        total = len(models)

        # Revenue at risk = revenue from critical + warning models
        revenue_at_risk = sum(
            float(m.get("revenue_attribution", 0))
            for m in models
            if m["health_status"] in ("critical", "warning")
        )

        return {
            "total_models": total,
            "healthy": healthy,
            "warning": warning,
            "critical": critical,
            "unknown": unknown,
            "active_alerts": len(active_alerts),
            "pending_recommendations": len(pending_recs),
            "total_revenue_at_risk": revenue_at_risk,
            "fleet_health_pct": round((healthy / total * 100), 1) if total > 0 else 0,
        }
    except Exception as e:
        logger.error(f"Error computing fleet stats: {e}")
        return {
            "total_models": 0, "healthy": 0, "warning": 0, "critical": 0,
            "unknown": 0, "active_alerts": 0, "pending_recommendations": 0,
            "total_revenue_at_risk": 0, "fleet_health_pct": 0,
        }


# ── Health Computation ─────────────────────────────────────────

async def compute_model_health(model_id: str) -> HealthStatus:
    """
    Determine model health from its latest metrics.
    Rules:
    - Error rate > 5%  → critical
    - Error rate > 1% OR latency_p95 > 500ms OR cpu > 90%  → warning
    - Otherwise → healthy
    """
    result = (
        supabase.table("model_metrics")
        .select("*")
        .eq("model_id", model_id)
        .order("recorded_at", desc=True)
        .limit(1)
        .execute()
    )
    if not result.data:
        return HealthStatus.unknown

    m = result.data[0]
    error_rate = float(m.get("error_rate", 0))
    latency_p95 = float(m.get("latency_p95", 0) or 0)
    cpu = float(m.get("cpu_utilization", 0))
    memory = float(m.get("memory_utilization", 0))

    if error_rate > 0.05:
        return HealthStatus.critical
    if error_rate > 0.01 or latency_p95 > 500 or cpu > 90 or memory > 90:
        return HealthStatus.warning
    return HealthStatus.healthy


async def refresh_all_health_statuses():
    """Recompute health for every model and update the DB."""
    models_res = supabase.table("models").select("id").execute()
    if not models_res.data:
        return {"updated": 0}

    updated = 0
    for model in models_res.data:
        new_status = await compute_model_health(model["id"])
        supabase.table("models").update(
            {"health_status": new_status.value}
        ).eq("id", model["id"]).execute()
        updated += 1

    return {"updated": updated}


# ── Recommendation Engine ──────────────────────────────────────

async def generate_recommendations(model_id: Optional[str] = None):
    """
    Analyze metrics and generate operational recommendations.
    Checks for: high error rates, latency breaches, resource saturation, drift.
    """
    if model_id:
        models_res = supabase.table("models").select("*").eq("id", model_id).execute()
    else:
        models_res = supabase.table("models").select("*").execute()

    if not models_res.data:
        return []

    recommendations = []
    for model in models_res.data:
        mid = model["id"]
        metrics_res = (
            supabase.table("model_metrics")
            .select("*")
            .eq("model_id", mid)
            .order("recorded_at", desc=True)
            .limit(1)
            .execute()
        )
        if not metrics_res.data:
            continue

        m = metrics_res.data[0]
        error_rate = float(m.get("error_rate", 0))
        latency_p95 = float(m.get("latency_p95", 0) or 0)
        cpu = float(m.get("cpu_utilization", 0))
        drift = float(m.get("data_drift_score", 0) or 0)
        revenue = float(model.get("revenue_attribution", 0))

        # High error rate → rollback
        if error_rate > 0.03:
            rec = {
                "model_id": mid,
                "action_type": "rollback",
                "severity": "critical" if error_rate > 0.05 else "high",
                "title": f"Rollback {model['name']} — error rate at {error_rate*100:.1f}%",
                "reasoning": f"Error rate of {error_rate*100:.1f}% exceeds the 3% threshold. "
                             f"Latest latency p95 is {latency_p95:.0f}ms. Immediate rollback recommended.",
                "evidence": [
                    {"metric": "Error Rate", "current": f"{error_rate*100:.2f}%", "threshold": "3%"},
                    {"metric": "Latency p95", "current": f"{latency_p95:.0f}ms", "baseline": "200ms"},
                ],
                "risk_if_ignored": f"Estimated ${revenue/1000:.0f}K/day revenue impact.",
                "estimated_revenue_impact": revenue * error_rate,
                "status": "pending",
            }
            recommendations.append(rec)

        # High CPU → scale
        if cpu > 80:
            rec = {
                "model_id": mid,
                "action_type": "scale",
                "severity": "high" if cpu > 90 else "medium",
                "title": f"Scale {model['name']} — CPU at {cpu:.0f}%",
                "reasoning": f"CPU utilization at {cpu:.0f}% indicates resource saturation. "
                             f"Horizontal scaling recommended to maintain SLA compliance.",
                "evidence": [
                    {"metric": "CPU Utilization", "current": f"{cpu:.0f}%", "threshold": "80%"},
                ],
                "risk_if_ignored": "Latency degradation and potential SLA breach under load.",
                "estimated_revenue_impact": revenue * 0.05,
                "status": "pending",
            }
            recommendations.append(rec)

        # Data drift → retrain
        if drift > 0.25:
            rec = {
                "model_id": mid,
                "action_type": "retrain",
                "severity": "high" if drift > 0.4 else "medium",
                "title": f"Retrain {model['name']} — data drift score {drift:.2f}",
                "reasoning": f"Data drift PSI score of {drift:.2f} exceeds the 0.25 threshold. "
                             f"Model predictions may no longer reflect current data distribution.",
                "evidence": [
                    {"metric": "Data Drift (PSI)", "current": f"{drift:.2f}", "threshold": "0.25"},
                ],
                "risk_if_ignored": "Prediction accuracy degradation and potential revenue loss.",
                "estimated_revenue_impact": revenue * drift * 0.5,
                "status": "pending",
            }
            recommendations.append(rec)

    # Insert recommendations
    if recommendations:
        supabase.table("recommendations").insert(recommendations).execute()

    return recommendations
