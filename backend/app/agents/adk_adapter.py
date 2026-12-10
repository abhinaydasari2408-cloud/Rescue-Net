"""
Google Agent Development Kit (ADK) integration adapter.

Provides a clean integration point for `google-adk` when installed and configured
with ENABLE_GOOGLE_ADK=true and GEMINI_API_KEY, while allowing deterministic modular
Python execution when running offline or without ADK credentials.
"""

from typing import Any, Dict, List
from app.core.config import get_settings


class GoogleADKBridge:
    """Inspects ADK availability and exposes coordinator metadata."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self.adk_installed = False
        try:
            import google.adk  # noqa: F401
            self.adk_installed = True
        except ImportError:
            self.adk_installed = False

    @property
    def is_adk_active(self) -> bool:
        return (
            self.adk_installed
            and self.settings.enable_google_adk
            and self.settings.is_gemini_configured
        )

    def get_integration_status(self) -> Dict[str, Any]:
        return {
            "adk_package_installed": self.adk_installed,
            "enable_google_adk": self.settings.enable_google_adk,
            "gemini_key_configured": self.settings.is_gemini_configured,
            "active_mode": "google_adk_live" if self.is_adk_active else "modular_python_orchestrator",
            "model": self.settings.gemini_model,
        }

    def build_adk_agent_specs(self) -> List[Dict[str, str]]:
        """Declarative agent topology matching Google ADK LlmAgent hierarchy."""
        return [
            {"id": "coordinator", "name": "RescueNetCoordinator", "type": "Sequential/Coordinator"},
            {"id": "disaster_agent", "name": "DisasterDetectionAgent", "type": "SubAgent"},
            {"id": "image_agent", "name": "ImageAnalysisAgent", "type": "SubAgent"},
            {"id": "weather_agent", "name": "WeatherMonitoringAgent", "type": "SubAgent"},
            {"id": "risk_agent", "name": "RiskAssessmentAgent", "type": "SubAgent"},
            {"id": "resource_agent", "name": "ResourceManagementAgent", "type": "SubAgent"},
            {"id": "route_agent", "name": "RouteOptimizationAgent", "type": "SubAgent"},
            {"id": "logistics_agent", "name": "LogisticsCoordinationAgent", "type": "SubAgent"},
        ]
