"""Agent 7: Logistics Coordination Agent."""

from typing import Any, Dict, List

from app.agents.base import BaseRescueAgent
from app.models.schemas import AgentRunResult


class LogisticsCoordinationAgent(BaseRescueAgent):
    agent_id = "logistics_agent"
    name = "Logistics Coordination Agent"
    role = "Vehicle & Dispatch Planner"

    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        state = context.get("state", {})
        vehicles: List[Dict[str, Any]] = state.get("vehicles", [])
        route_details = context.get("route_details", {})
        allocations = context.get("matched_allocations", [])

        available_vehicles = [v for v in vehicles if v.get("status") == "Available"]
        selected_vehicle = available_vehicles[0] if available_vehicles else (vehicles[0] if vehicles else None)

        origin = route_details.get("starting_warehouse", "Highland Hub")
        destination = route_details.get("destination", context.get("location", "Rivergate North"))
        rec_route = route_details.get("recommended_route") or {}
        eta_mins = rec_route.get("estimated_duration_mins", 35)

        supplies_text = ", ".join(
            f"{a['product_name']} ({a['proposed_allocation']} {a['unit']})"
            for a in allocations[:3]
        ) or context.get("requested_supplies", "Emergency Relief Kit")

        dispatch_plan = {
            "vehicle_id": selected_vehicle["vehicle_id"] if selected_vehicle else "TRK-STANDBY",
            "vehicle_type": selected_vehicle["type"] if selected_vehicle else "Standby Relief Truck",
            "driver_name": selected_vehicle["driver_name"] if selected_vehicle else "Unassigned (Sample)",
            "starting_point": origin,
            "destination": destination,
            "assigned_supplies": supplies_text,
            "route_nodes": rec_route.get("nodes", [origin, destination]),
            "estimated_arrival": f"{eta_mins} mins (Simulated)",
            "requires_human_approval": True,
        }

        summary = (
            f"Prepared proposed dispatch for {dispatch_plan['vehicle_id']} "
            f"({dispatch_plan['driver_name']}) from {origin} to {destination}. "
            "Awaiting human commander approval."
        )
        return self.build_result(
            task="Assign relief vehicle & draft dispatch schedule",
            summary=summary,
            details=dispatch_plan,
        )
