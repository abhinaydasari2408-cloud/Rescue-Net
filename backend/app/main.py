"""Main FastAPI entry point for RescueNet AI."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import (
    routes_agents,
    routes_alerts,
    routes_dashboard,
    routes_deliveries,
    routes_images,
    routes_inventory,
    routes_reports,
    routes_requests,
    routes_routing,
    routes_settings,
)
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title="RescueNet AI API",
    description="Autonomous Emergency Response & Intelligent Supply Chain Coordination Backend",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded disaster images safely from backend/uploads
app.mount("/uploads", StaticFiles(directory=str(settings.uploads_dir)), name="uploads")


@app.get("/api/health")
def health_check() -> dict:
    return {"status": "healthy", "service": "RescueNet AI Backend"}


app.include_router(routes_dashboard.router, prefix="/api")
app.include_router(routes_images.router, prefix="/api")
app.include_router(routes_agents.router, prefix="/api")
app.include_router(routes_inventory.router, prefix="/api")
app.include_router(routes_requests.router, prefix="/api")
app.include_router(routes_routing.router, prefix="/api")
app.include_router(routes_deliveries.router, prefix="/api")
app.include_router(routes_alerts.router, prefix="/api")
app.include_router(routes_reports.router, prefix="/api")
app.include_router(routes_settings.router, prefix="/api")
