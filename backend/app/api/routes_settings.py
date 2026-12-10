"""System integration status and basic auth session endpoints."""

from typing import Any, Dict
from fastapi import APIRouter, Depends

from app.core.config import get_settings
from app.core.security import get_current_commander
from app.services.storage import get_storage
from app.workflows.emergency_response_workflow import get_coordinator

router = APIRouter(tags=["Settings & Auth"])


@router.get("/settings/status")
def get_system_status() -> Dict[str, Any]:
    settings = get_settings()
    storage = get_storage()
    adk_status = get_coordinator().adk_bridge.get_integration_status()
    return {
        "app_name": settings.app_name,
        "environment": settings.app_env,
        "integrations": {
            "gemini_vision": {
                "configured": settings.is_gemini_configured,
                "mode": "Live Gemini API" if settings.is_gemini_configured else "Demo Mode (Simulated)",
                "model": settings.gemini_model,
            },
            "google_adk": {
                "configured": adk_status["active_mode"] == "google_adk_live",
                "mode": adk_status["active_mode"],
                "adk_package_installed": adk_status["adk_package_installed"],
            },
            "database": {
                "configured": storage.storage_mode == "firebase_firestore",
                "mode": "Firebase Firestore" if storage.storage_mode == "firebase_firestore" else "Local JSON Development Storage",
            },
            "weather_api": {
                "configured": settings.is_weather_configured,
                "mode": "Live OpenWeatherMap" if settings.is_weather_configured else "Scenario Simulated Weather",
            },
            "maps_routing": {
                "configured": settings.is_maps_configured,
                "mode": "Google Maps Platform" if settings.is_maps_configured else "OpenStreetMap Leaflet + Dijkstra Graph Simulation",
            },
        },
        "safety_policy": {
            "human_approval_required_for_dispatch": True,
            "auto_external_orders": False,
        },
    }


@router.get("/auth/me")
def get_commander_profile(commander: Dict[str, Any] = Depends(get_current_commander)) -> Dict[str, Any]:
    return commander
