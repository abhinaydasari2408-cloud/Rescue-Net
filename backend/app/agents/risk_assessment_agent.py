"""Agent 4: Risk Assessment Agent."""

from typing import Any, Dict

from app.agents.base import BaseRescueAgent
from app.models.schemas import AgentRunResult


class RiskAssessmentAgent(BaseRescueAgent):
    agent_id = "risk_agent"
    name = "Risk Assessment Agent"
    role = "Severity & Priority Scorer"

    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        people_affected = int(context.get("people_affected") or 0)
        disaster_type = context.get("disaster_type", "Flood")
        image_details = context.get("image_details", {})
        weather_details = context.get("weather_details", {})

        score = 45
        if people_affected >= 3000:
            score += 25
        elif people_affected >= 1000:
            score += 18
        elif people_affected >= 300:
            score += 10

        img_sev = image_details.get("severity_level")
        if img_sev == "Critical":
            score += 20
        elif img_sev == "High":
            score += 12

        weather_risk = weather_details.get("delivery_risk", "Medium")
        if weather_risk == "Critical":
            score += 12
        elif weather_risk == "High":
            score += 8

        score = min(99, score)
        if score >= 85:
            priority = "Critical"
        elif score >= 68:
            priority = "High"
        elif score >= 48:
            priority = "Medium"
        else:
            priority = "Low"

        summary = (
            f"Calculated priority score {score}/100 ({priority}) for {disaster_type} "
            f"impacting ~{people_affected} people."
        )
        return self.build_result(
            task="Calculate emergency severity & response priority",
            summary=summary,
            details={
                "priority_score": score,
                "priority_level": priority,
                "people_affected": people_affected,
                "weather_risk": weather_risk,
                "image_severity": img_sev,
            },
        )
