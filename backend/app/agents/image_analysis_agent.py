"""Agent 1: Image Analysis Agent."""

from typing import Any, Dict

from app.agents.base import BaseRescueAgent
from app.models.schemas import AgentRunResult


class ImageAnalysisAgent(BaseRescueAgent):
    agent_id = "image_agent"
    name = "Image Analysis Agent"
    role = "Visual Damage & Hazard Inspector"

    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        state = context.get("state", {})
        image_analysis_id = context.get("image_analysis_id")
        location = context.get("location", "Rivergate North")

        analyses = state.get("ai_analysis_results", [])
        matched = None
        if image_analysis_id:
            matched = next((a for a in analyses if a.get("analysis_id") == image_analysis_id), None)
        elif analyses:
            # Check if there is a recent analysis for this location
            matched = next(
                (a for a in analyses if a.get("location", "").lower() == location.lower()),
                analyses[0],
            )

        if matched:
            mode = matched.get("analysis_mode", "demo_simulated")
            hazards = matched.get("identified_hazards", [])
            severity = matched.get("severity_level", "High")
            summary = (
                f"Reviewed imagery '{matched.get('image_filename')}' ({mode}): "
                f"{matched.get('detected_disaster_type')} — Severity {severity}, "
                f"{len(hazards)} hazard(s) flagged."
            )
            return self.build_result(
                task=f"Inspect visual damage evidence for {location}",
                summary=summary,
                details={
                    "image_available": True,
                    "analysis_id": matched.get("analysis_id"),
                    "severity_level": severity,
                    "identified_hazards": hazards,
                    "analysis_mode": mode,
                },
                mode=mode,
            )

        return self.build_result(
            task=f"Check visual evidence for {location}",
            summary="No disaster image attached for this report; proceeding with text & sensor telemetry.",
            details={"image_available": False, "severity_level": None, "identified_hazards": []},
        )
