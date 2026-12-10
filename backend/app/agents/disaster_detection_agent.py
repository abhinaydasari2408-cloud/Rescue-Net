"""Agent 3: Disaster Detection Agent."""

from typing import Any, Dict

from app.agents.base import BaseRescueAgent
from app.models.schemas import AgentRunResult
from app.services.seed_data import GRAPH_NODES


class DisasterDetectionAgent(BaseRescueAgent):
    agent_id = "disaster_agent"
    name = "Disaster Detection Agent"
    role = "Incident Parser & Zone Classifier"

    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        location = context.get("location", "Rivergate North")
        disaster_type = context.get("disaster_type", "Flood")
        description = context.get("description", "")
        state = context.get("state", {})

        known_zone = location in GRAPH_NODES
        active_incidents = [
            inc for inc in state.get("emergency_incidents", [])
            if inc.get("location", "").lower() == location.lower()
        ]

        keywords = []
        desc_lower = description.lower()
        for kw in ["flood", "collapse", "trapped", "medical", "water", "power", "bridge", "blocked", "cyclone", "shortage"]:
            if kw in desc_lower:
                keywords.append(kw)

        summary = (
            f"Classified {disaster_type} incident at {location} "
            f"({'mapped zone' if known_zone else 'ad-hoc sector'}); "
            f"matched {len(active_incidents)} existing incident(s)."
        )
        return self.build_result(
            task=f"Process emergency report for {location}",
            summary=summary,
            details={
                "location": location,
                "disaster_type": disaster_type,
                "known_zone": known_zone,
                "detected_signals": keywords or [disaster_type.lower()],
                "corroborated_incidents": len(active_incidents),
            },
        )
