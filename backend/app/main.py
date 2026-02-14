from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import models, metrics, alerts, recommendations, audit, dashboard, dependencies

app = FastAPI(
    title="AI Operations Copilot API",
    description="Backend API for AI Fleet Management, Health Monitoring, and Operational Decision Engine",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        settings.frontend_url,
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(models.router, prefix="/api/models", tags=["Models"])
app.include_router(metrics.router, prefix="/api/metrics", tags=["Metrics"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["Alerts"])
app.include_router(recommendations.router, prefix="/api/recommendations", tags=["Recommendations"])
app.include_router(dependencies.router, prefix="/api/dependencies", tags=["Dependencies"])
app.include_router(audit.router, prefix="/api/audit", tags=["Audit"])


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "healthy", "service": "ai-ops-copilot-api", "version": "1.0.0"}


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "AI Operations Copilot API",
        "docs": "/docs",
        "health": "/health",
    }
