"""Agent 6: Route Optimization Agent."""

from typing import Any, Dict

from app.agents.base import BaseRescueAgent
from app.models.schemas import AgentRunResult
from app.services.route_solver import compute_safe_routes
from app.services.seed_data import GRAPH_NODES


class RouteOptimizationAgent(BaseRescueAgent):
    agent_id = "route_agent"
    name = "Route Optimization Agent"
    role = "Safe Path Graph Solver"

    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        state = context.get("state", {})
        origin = context.get("recommended_warehouse", "Highland Hub")
        destination = context.get("location", "Rivergate North")
        if destination not in GRAPH_NODES:
            destination = "Rivergate North"

        blocked_roads = [b["road_name"] for b in state.get("blocked_roads", [])]
        hazard_locations = [
            inc["location"]
            for inc in state.get("emergency_incidents", [])
            if inc.get("severity") == "Critical" and inc.get("location") != destination
        ]

        route_result = compute_safe_routes(
            starting_warehouse=origin,
            destination=destination,
            blocked_roads=blocked_roads,
            hazard_locations=hazard_locations,
        )

        # Conflict check: if primary warehouse is cut off, fallback to Central Depot
        if not route_result.get("found") and origin != "Central Depot":
            route_result = compute_safe_routes(
                starting_warehouse="Central Depot",
                destination=destination,
                blocked_roads=blocked_roads,
                hazard_locations=hazard_locations,
            )

        if route_result.get("found"):
            rec = route_result["recommended_route"]
            summary = (
                f"Selected {' -> '.join(rec['nodes'])} "
                f"({rec['distance_km']} km, ~{rec['estimated_duration_mins']} mins, "
                f"Risk: {route_result['risk_level']}). Avoided {len(blocked_roads)} blocked road(s)."
            )
        else:
            summary = "No open route found avoiding blocked segments; manual air/boat staging advised."

        return self.build_result(
            task=f"Calculate safer delivery route from {origin} to {destination}",
            summary=summary,
            details=route_result,
        )
