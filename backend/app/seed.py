"""
Seed data script — populates the database with realistic demo data for development.
Run: python -m app.seed
"""

import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import supabase
from datetime import datetime, timedelta
import random
import uuid

random.seed(42)


def main():
    print("🌱 Seeding AI Operations Copilot database...")

    # ── Clear existing data ────────────────────────────────
    print("  Clearing existing data...")
    for table in ["recommendations", "model_metrics", "alerts", "audit_logs", "model_dependencies", "models"]:
        supabase.table(table).delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()

    # ── Seed Models ────────────────────────────────────────
    print("  Creating models...")
    models_data = [
        {
            "name": "Fraud Detection v3",
            "version": "3.2.1",
            "framework": "pytorch",
            "description": "Real-time transaction fraud detection using gradient boosted trees + neural ensemble",
            "owner_team": "Risk Engineering",
            "business_use_case": "Payment fraud prevention",
            "deployment_environment": "production",
            "health_status": "critical",
            "lifecycle_stage": "production",
            "business_criticality": 10,
            "revenue_attribution": 2400000,
            "tags": ["fraud", "real-time", "payments", "critical-path"],
        },
        {
            "name": "Recommendation Engine v2",
            "version": "2.8.0",
            "framework": "tensorflow",
            "description": "Collaborative filtering + content-based hybrid recommendation system",
            "owner_team": "Growth",
            "business_use_case": "Product recommendations",
            "deployment_environment": "production",
            "health_status": "healthy",
            "lifecycle_stage": "production",
            "business_criticality": 9,
            "revenue_attribution": 1800000,
            "tags": ["recommendations", "personalization", "engagement"],
        },
        {
            "name": "Dynamic Pricing v2",
            "version": "2.1.0",
            "framework": "xgboost",
            "description": "Real-time price optimization using demand forecasting and competitive analysis",
            "owner_team": "Revenue Ops",
            "business_use_case": "Price optimization",
            "deployment_environment": "production",
            "health_status": "warning",
            "lifecycle_stage": "production",
            "business_criticality": 9,
            "revenue_attribution": 3200000,
            "tags": ["pricing", "revenue", "optimization"],
        },
        {
            "name": "Risk Assessment v4",
            "version": "4.0.3",
            "framework": "scikit-learn",
            "description": "Customer credit risk scoring with explainable AI for compliance",
            "owner_team": "Risk Engineering",
            "business_use_case": "Credit risk assessment",
            "deployment_environment": "production",
            "health_status": "healthy",
            "lifecycle_stage": "production",
            "business_criticality": 8,
            "revenue_attribution": 950000,
            "tags": ["risk", "compliance", "explainable-ai"],
        },
        {
            "name": "Churn Predictor v1",
            "version": "1.4.2",
            "framework": "scikit-learn",
            "description": "Customer churn probability prediction for proactive retention",
            "owner_team": "Customer Success",
            "business_use_case": "Customer retention",
            "deployment_environment": "production",
            "health_status": "healthy",
            "lifecycle_stage": "production",
            "business_criticality": 7,
            "revenue_attribution": 620000,
            "tags": ["churn", "retention", "customer-success"],
        },
        {
            "name": "Sentiment Analyzer v2",
            "version": "2.0.1",
            "framework": "huggingface",
            "description": "Multi-language sentiment analysis for customer feedback and social media",
            "owner_team": "NLP Team",
            "business_use_case": "Customer sentiment tracking",
            "deployment_environment": "production",
            "health_status": "healthy",
            "lifecycle_stage": "production",
            "business_criticality": 5,
            "revenue_attribution": 180000,
            "tags": ["nlp", "sentiment", "text-analysis"],
        },
        {
            "name": "Demand Forecaster v3",
            "version": "3.1.0",
            "framework": "pytorch",
            "description": "Time-series demand forecasting for inventory optimization",
            "owner_team": "Supply Chain",
            "business_use_case": "Inventory planning",
            "deployment_environment": "production",
            "health_status": "warning",
            "lifecycle_stage": "production",
            "business_criticality": 8,
            "revenue_attribution": 1400000,
            "tags": ["forecasting", "supply-chain", "time-series"],
        },
        {
            "name": "Image Classifier v5",
            "version": "5.0.0-beta",
            "framework": "pytorch",
            "description": "Visual quality inspection for manufacturing defect detection",
            "owner_team": "Computer Vision",
            "business_use_case": "Quality control",
            "deployment_environment": "staging",
            "health_status": "healthy",
            "lifecycle_stage": "staging",
            "business_criticality": 6,
            "revenue_attribution": 0,
            "tags": ["computer-vision", "quality", "manufacturing", "beta"],
        },
        {
            "name": "Search Ranker v2",
            "version": "2.3.0",
            "framework": "tensorflow",
            "description": "Learning-to-rank model for search result relevance",
            "owner_team": "Search",
            "business_use_case": "Search relevance",
            "deployment_environment": "production",
            "health_status": "healthy",
            "lifecycle_stage": "production",
            "business_criticality": 7,
            "revenue_attribution": 850000,
            "tags": ["search", "ranking", "relevance"],
        },
        {
            "name": "Legacy Scoring v1",
            "version": "1.0.0",
            "framework": "custom",
            "description": "Legacy customer scoring model — scheduled for deprecation",
            "owner_team": "Platform",
            "business_use_case": "Customer scoring",
            "deployment_environment": "production",
            "health_status": "warning",
            "lifecycle_stage": "deprecated",
            "business_criticality": 3,
            "revenue_attribution": 50000,
            "tags": ["legacy", "deprecated", "migration-pending"],
        },
    ]

    result = supabase.table("models").insert(models_data).execute()
    models = result.data
    model_ids = {m["name"]: m["id"] for m in models}
    print(f"  ✓ Created {len(models)} models")

    # ── Seed Metrics ───────────────────────────────────────
    print("  Generating metrics (24h of data)...")
    metrics_data = []
    now = datetime.utcnow()

    for model in models:
        mid = model["id"]
        health = model["health_status"]

        # Generate 24 data points (1 per hour)
        for h in range(24):
            ts = (now - timedelta(hours=23 - h)).isoformat()

            if health == "critical":
                base_error = 0.06 + random.uniform(-0.01, 0.03)
                base_latency = 380 + random.uniform(-50, 150)
                base_cpu = 85 + random.uniform(-5, 15)
            elif health == "warning":
                base_error = 0.015 + random.uniform(-0.005, 0.01)
                base_latency = 200 + random.uniform(-30, 100)
                base_cpu = 70 + random.uniform(-10, 20)
            else:
                base_error = 0.003 + random.uniform(-0.002, 0.005)
                base_latency = 45 + random.uniform(-10, 30)
                base_cpu = 35 + random.uniform(-10, 25)

            metrics_data.append({
                "model_id": mid,
                "latency_p50": max(5, base_latency * 0.4 + random.uniform(-5, 5)),
                "latency_p95": max(10, base_latency + random.uniform(-10, 10)),
                "latency_p99": max(15, base_latency * 2.2 + random.uniform(-20, 20)),
                "request_count": random.randint(8000, 50000),
                "error_rate": max(0, min(1, base_error)),
                "throughput": random.uniform(500, 15000),
                "cpu_utilization": max(0, min(100, base_cpu)),
                "memory_utilization": max(0, min(100, base_cpu * 0.8 + random.uniform(-10, 10))),
                "gpu_utilization": max(0, min(100, random.uniform(20, 90))) if model["framework"] in ("pytorch", "tensorflow") else None,
                "data_drift_score": max(0, min(1, 0.08 + random.uniform(-0.05, 0.35 if health == "critical" else 0.1))),
                "prediction_drift_score": max(0, min(1, 0.05 + random.uniform(-0.03, 0.2 if health != "healthy" else 0.05))),
                "recorded_at": ts,
            })

    # Insert in batches of 50
    for i in range(0, len(metrics_data), 50):
        batch = metrics_data[i:i+50]
        supabase.table("model_metrics").insert(batch).execute()
    print(f"  ✓ Created {len(metrics_data)} metric records")

    # ── Seed Alerts ────────────────────────────────────────
    print("  Creating alerts...")
    alerts_data = [
        {
            "model_id": model_ids["Fraud Detection v3"],
            "severity": "critical",
            "type": "performance",
            "title": "Error rate spike — Fraud Detection v3",
            "message": "Error rate has exceeded 6% for the past 2 hours. Immediate attention required.",
            "status": "active",
        },
        {
            "model_id": model_ids["Fraud Detection v3"],
            "severity": "high",
            "type": "drift",
            "title": "Data drift detected — Fraud Detection v3",
            "message": "PSI score of 0.38 indicates significant distribution shift in transaction features.",
            "status": "active",
        },
        {
            "model_id": model_ids["Dynamic Pricing v2"],
            "severity": "medium",
            "type": "performance",
            "title": "Latency increase — Dynamic Pricing v2",
            "message": "p95 latency has increased 40% over baseline. CPU utilization trending upward.",
            "status": "active",
        },
        {
            "model_id": model_ids["Demand Forecaster v3"],
            "severity": "medium",
            "type": "drift",
            "title": "Prediction drift — Demand Forecaster v3",
            "message": "Prediction drift score of 0.22 suggests seasonal pattern change.",
            "status": "acknowledged",
        },
        {
            "model_id": model_ids["Legacy Scoring v1"],
            "severity": "low",
            "type": "lifecycle",
            "title": "Deprecation reminder — Legacy Scoring v1",
            "message": "Model has been in deprecated stage for 60 days. Migration to Risk Assessment v4 recommended.",
            "status": "active",
        },
        {
            "model_id": model_ids["Recommendation Engine v2"],
            "severity": "low",
            "type": "performance",
            "title": "Throughput anomaly — Recommendation Engine v2",
            "message": "Brief throughput dip detected during deployment window. Self-resolved.",
            "status": "resolved",
        },
    ]
    supabase.table("alerts").insert(alerts_data).execute()
    print(f"  ✓ Created {len(alerts_data)} alerts")

    # ── Seed Recommendations ──────────────────────────────
    print("  Creating recommendations...")
    recs_data = [
        {
            "model_id": model_ids["Fraud Detection v3"],
            "action_type": "rollback",
            "severity": "critical",
            "title": "Rollback Fraud Detection v3 to v3.1.8",
            "reasoning": "Error rate at 7.2% (threshold: 3%). Data drift PSI 0.38 suggests training data mismatch. Rolling back to last stable version while root cause is investigated.",
            "evidence": [
                {"metric": "Error Rate", "current": "7.2%", "baseline": "0.8%", "threshold": "3%"},
                {"metric": "Data Drift (PSI)", "current": "0.38", "threshold": "0.25"},
                {"metric": "Revenue Impact", "current": "$172K/day at risk"},
            ],
            "risk_if_ignored": "Estimated $172K/day revenue impact from false negatives allowing fraudulent transactions.",
            "estimated_revenue_impact": 172000,
            "status": "pending",
        },
        {
            "model_id": model_ids["Dynamic Pricing v2"],
            "action_type": "scale",
            "severity": "high",
            "title": "Scale Dynamic Pricing v2 — CPU saturation",
            "reasoning": "CPU utilization averaging 82% with peaks at 95%. Horizontal scaling from 3 to 5 replicas recommended to maintain sub-200ms latency SLA.",
            "evidence": [
                {"metric": "CPU Utilization", "current": "82% avg", "peak": "95%", "threshold": "80%"},
                {"metric": "Latency p95", "current": "285ms", "SLA": "200ms"},
            ],
            "risk_if_ignored": "SLA breach likely within 48 hours as traffic grows.",
            "estimated_revenue_impact": 45000,
            "status": "pending",
        },
        {
            "model_id": model_ids["Demand Forecaster v3"],
            "action_type": "retrain",
            "severity": "medium",
            "title": "Retrain Demand Forecaster v3 — seasonal drift",
            "reasoning": "Prediction drift score of 0.22 suggests the model hasn't adapted to recent seasonal patterns. Retraining with last 90 days of data recommended.",
            "evidence": [
                {"metric": "Prediction Drift", "current": "0.22", "threshold": "0.15"},
                {"metric": "Forecast Accuracy", "current": "78%", "baseline": "91%"},
            ],
            "risk_if_ignored": "Inventory planning inaccuracy could lead to $140K in excess stock.",
            "estimated_revenue_impact": 28000,
            "status": "pending",
        },
        {
            "model_id": model_ids["Legacy Scoring v1"],
            "action_type": "deprecate",
            "severity": "low",
            "title": "Complete deprecation of Legacy Scoring v1",
            "reasoning": "Model has been in deprecated stage for 60+ days. All downstream consumers have migrated to Risk Assessment v4. Safe to archive.",
            "evidence": [
                {"metric": "Active Consumers", "current": "0", "previous": "3"},
                {"metric": "Days Deprecated", "current": "62"},
            ],
            "risk_if_ignored": "Unnecessary infrastructure cost of ~$2K/month.",
            "estimated_revenue_impact": 2000,
            "status": "approved",
            "approved_by": "ops-team",
        },
    ]
    supabase.table("recommendations").insert(recs_data).execute()
    print(f"  ✓ Created {len(recs_data)} recommendations")

    # ── Seed Dependencies ─────────────────────────────────
    print("  Creating model dependencies...")
    deps_data = [
        {
            "source_model_id": model_ids["Recommendation Engine v2"],
            "target_model_id": model_ids["Search Ranker v2"],
            "dependency_type": "data_flow",
            "description": "Recommendation scores feed into search re-ranking",
        },
        {
            "source_model_id": model_ids["Risk Assessment v4"],
            "target_model_id": model_ids["Fraud Detection v3"],
            "dependency_type": "feature_input",
            "description": "Risk scores are used as input features for fraud detection",
        },
        {
            "source_model_id": model_ids["Demand Forecaster v3"],
            "target_model_id": model_ids["Dynamic Pricing v2"],
            "dependency_type": "pipeline",
            "description": "Demand forecasts drive pricing optimization inputs",
        },
        {
            "source_model_id": model_ids["Sentiment Analyzer v2"],
            "target_model_id": model_ids["Churn Predictor v1"],
            "dependency_type": "feature_input",
            "description": "Sentiment scores from support tickets feed churn prediction",
        },
        {
            "source_model_id": model_ids["Legacy Scoring v1"],
            "target_model_id": model_ids["Risk Assessment v4"],
            "dependency_type": "fallback",
            "description": "Legacy scoring serves as fallback if Risk Assessment v4 is unavailable",
        },
    ]
    supabase.table("model_dependencies").insert(deps_data).execute()
    print(f"  ✓ Created {len(deps_data)} dependencies")

    # ── Seed Audit Logs ───────────────────────────────────
    print("  Creating audit logs...")
    audit_data = [
        {
            "entity_type": "model",
            "entity_id": model_ids["Fraud Detection v3"],
            "action": "model.deployed",
            "actor": "ci-pipeline",
            "details": {"version": "3.2.1", "environment": "production"},
        },
        {
            "entity_type": "model",
            "entity_id": model_ids["Fraud Detection v3"],
            "action": "alert.triggered",
            "actor": "monitoring-system",
            "details": {"alert_type": "performance", "severity": "critical"},
        },
        {
            "entity_type": "recommendation",
            "entity_id": model_ids["Legacy Scoring v1"],
            "action": "decision.approved",
            "actor": "ops-team",
            "details": {"action_type": "deprecate", "model": "Legacy Scoring v1"},
        },
        {
            "entity_type": "model",
            "entity_id": model_ids["Image Classifier v5"],
            "action": "model.created",
            "actor": "cv-team",
            "details": {"version": "5.0.0-beta", "stage": "staging"},
        },
        {
            "entity_type": "model",
            "entity_id": model_ids["Recommendation Engine v2"],
            "action": "model.updated",
            "actor": "growth-team",
            "details": {"changes": ["version", "metadata"], "from": "2.7.0", "to": "2.8.0"},
        },
    ]
    supabase.table("audit_logs").insert(audit_data).execute()
    print(f"  ✓ Created {len(audit_data)} audit log entries")

    print("\n✅ Seeding complete! Database populated with demo data.")
    print(f"   Models: {len(models)}")
    print(f"   Metrics: {len(metrics_data)} data points")
    print(f"   Alerts: {len(alerts_data)}")
    print(f"   Recommendations: {len(recs_data)}")
    print(f"   Dependencies: {len(deps_data)}")
    print(f"   Audit Logs: {len(audit_data)}")


if __name__ == "__main__":
    main()
