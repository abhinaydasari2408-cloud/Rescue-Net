"""Agent 2: Weather Monitoring Agent."""

from typing import Any, Dict

from app.agents.base import BaseRescueAgent
from app.models.schemas import AgentRunResult
from app.services.weather_service import get_weather_assessment


class WeatherMonitoringAgent(BaseRescueAgent):
    agent_id = "weather_agent"
    name = "Weather Monitoring Agent"
    role = "Atmospheric & Hazard Monitor"

    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        state = context.get("state", {})
        scenario = state.get("active_scenario", "severe_flooding")
        location = context.get("location", "Rivergate North")

        weather = get_weather_assessment(scenario, location)
        summary = (
            f"Weather delivery risk for {location}: {weather['delivery_risk']} "
            f"({weather['summary']})."
        )
        return self.build_result(
            task=f"Assess weather & transport risks near {location}",
            summary=summary,
            details=weather,
            mode=weather["mode"],
        )
