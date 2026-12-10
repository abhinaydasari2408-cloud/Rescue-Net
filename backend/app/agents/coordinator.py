"""Central AI Coordinator orchestrating the 7 specialized RescueNet agents."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from app.agents.adk_adapter import GoogleADKBridge
from app.agents.disaster_detection_agent import DisasterDetectionAgent
from app.agents.image_analysis_agent import ImageAnalysisAgent
from app.agents.logistics_coordination_agent import LogisticsCoordinationAgent
from app.agents.resource_management_agent import ResourceManagementAgent
from app.agents.risk_assessment_agent import RiskAssessmentAgent
from app.agents.route_optimization_agent import RouteOptimizationAgent
from app.agents.weather_monitoring_agent import WeatherMonitoringAgent
from app.models.schemas import AgentRunResult, EmergencyWorkflowInput
from app.services.alert_service import create_alert_record


class CentralAICoordinator:
    """
    Coordinates all 7 specialized agents across the 10-step Emergency Response Workflow,
    resolves resource/route conflicts, and prepares a human-approvable response plan.
    """

    def __init__(self) -> None:
        self.adk_bridge = GoogleADKBridge()
        self.disaster_agent = DisasterDetectionAgent()
        self.image_agent = ImageAnalysisAgent()
        self.weather_agent = WeatherMonitoringAgent()
        self.risk_agent = RiskAssessmentAgent()
        self.resource_agent = ResourceManagementAgent()
        self.route_agent = RouteOptimizationAgent()
        self.logistics_agent = LogisticsCoordinationAgent()

    def get_agent_roster(self, state: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Return live agent roster enriched with latest activity from state."""
        activities = state.get("ai_agent_activities", [])
        specs = [
            ("coordinator", "Central AI Coordinator", "Multi-Agent Orchestrator & Conflict Resolver"),
            (self.image_agent.agent_id, self.image_agent.name, self.image_agent.role),
            (self.weather_agent.agent_id, self.weather_agent.name, self.weather_agent.role),
            (self.disaster_agent.agent_id, self.disaster_agent.name, self.disaster_agent.role),
            (self.risk_agent.agent_id, self.risk_agent.name, self.risk_agent.role),
            (self.resource_agent.agent_id, self.resource_agent.name, self.resource_agent.role),
            (self.route_agent.agent_id, self.route_agent.name, self.route_agent.role),
            (self.logistics_agent.agent_id, self.logistics_agent.name, self.logistics_agent.role),
        ]
        roster = []
        for agent_id, name, role in specs:
            agent_logs = [a for a in activities if a.get("agent_id") == agent_id]
            latest = agent_logs[0] if agent_logs else None
            roster.append(
                {
                    "agent_id": agent_id,
                    "name": name,
                    "role": role,
                    "status": "Online",
                    "current_task": latest["task"] if latest else "Monitoring scenario telemetry",
                    "last_activity": latest["timestamp"] if latest else None,
                    "output_summary": latest["summary"] if latest else "Standby and ready for workflow orchestration.",
                    "history_count": len(agent_logs),
                }
            )
        return roster

    def execute_emergency_workflow(
        self, state: Dict[str, Any], payload: EmergencyWorkflowInput
    ) -> Dict[str, Any]:
        """Run steps 1-10 of the Automated Emergency Response Workflow."""
        run_id = f"PLAN-{uuid.uuid4().hex[:8].upper()}"
        now = datetime.now(timezone.utc).isoformat()
        context: Dict[str, Any] = {
            "state": state,
            "location": payload.location,
            "disaster_type": payload.disaster_type,
            "description": payload.description,
            "people_affected": payload.people_affected,
            "requested_supplies": payload.requested_supplies,
            "requested_quantity": payload.requested_quantity,
            "image_analysis_id": payload.image_analysis_id,
        }

        steps: List[AgentRunResult] = []

        # Step 2: Disaster Detection Agent
        res_disaster = self.disaster_agent.run(context)
        steps.append(res_disaster)
        context["disaster_details"] = res_disaster.details

        # Step 3: Image Analysis Agent
        res_image = self.image_agent.run(context)
        steps.append(res_image)
        context["image_details"] = res_image.details

        # Step 4: Weather Monitoring Agent
        res_weather = self.weather_agent.run(context)
        steps.append(res_weather)
        context["weather_details"] = res_weather.details

        # Step 5: Risk Assessment Agent
        res_risk = self.risk_agent.run(context)
        steps.append(res_risk)
        context["risk_details"] = res_risk.details

        # Step 6: Resource Management Agent
        res_resource = self.resource_agent.run(context)
        steps.append(res_resource)
        context["recommended_warehouse"] = res_resource.details.get("recommended_warehouse", "Highland Hub")
        context["matched_allocations"] = res_resource.details.get("matched_allocations", [])

        # Step 7: Route Optimization Agent
        res_route = self.route_agent.run(context)
        steps.append(res_route)
        context["route_details"] = res_route.details

        # Step 8: Logistics Coordination Agent
        res_logistics = self.logistics_agent.run(context)
        steps.append(res_logistics)
        context["dispatch_plan"] = res_logistics.details

        # Step 9: Conflict Resolution & Central Synthesis
        conflicts_resolved: List[str] = []
        route_origin = res_route.details.get("starting_warehouse")
        resource_origin = res_resource.details.get("recommended_warehouse")
        if route_origin and resource_origin and route_origin != resource_origin:
            conflicts_resolved.append(
                f"Route conflict resolved: '{resource_origin}' corridor was obstructed; "
                f"reassigned staging origin to '{route_origin}'."
            )

        weather_risk = res_weather.details.get("delivery_risk", "Medium")
        if weather_risk == "Critical":
            conflicts_resolved.append(
                "Weather conflict resolved: Critical atmospheric risk detected — "
                "added high-clearance vehicle requirement and field verification hold."
            )

        if not conflicts_resolved:
            conflicts_resolved.append("No cross-agent conflicts detected; resource, route, and fleet plans aligned.")

        coord_summary = (
            f"Coordinated {res_risk.details.get('priority_level', 'High')} priority response for "
            f"{payload.location} (Score {res_risk.details.get('priority_score')}/100). "
            f"Proposed dispatch: {res_logistics.details.get('vehicle_id')} from "
            f"{res_logistics.details.get('starting_point')} to {res_logistics.details.get('destination')}. "
            "Human approval required before execution."
        )

        coord_result = AgentRunResult(
            agent_id="coordinator",
            agent_name="Central AI Coordinator",
            role="Multi-Agent Orchestrator & Conflict Resolver",
            status="Awaiting Human Approval",
            task=f"Synthesize 7-agent plan for {payload.location}",
            summary=coord_summary,
            details={
                "workflow_run_id": run_id,
                "conflicts_resolved": conflicts_resolved,
                "adk_status": self.adk_bridge.get_integration_status(),
            },
            timestamp=now,
            mode=self.adk_bridge.get_integration_status()["active_mode"],
        )
        steps.append(coord_result)

        # Persist agent activity logs
        for step in steps:
            state.setdefault("ai_agent_activities", []).insert(
                0,
                {
                    "activity_id": f"ACT-{uuid.uuid4().hex[:6].upper()}",
                    "agent_id": step.agent_id,
                    "agent_name": step.agent_name,
                    "role": step.role,
                    "task": step.task,
                    "summary": step.summary,
                    "status": step.status,
                    "timestamp": step.timestamp,
                },
            )
        state["ai_agent_activities"] = state["ai_agent_activities"][:60]

        # Record a new Emergency Request & Incident if not already created
        new_req_id = f"REQ-{uuid.uuid4().hex[:4].upper()}"
        priority_level = res_risk.details.get("priority_level", "High")
        new_req = {
            "request_id": new_req_id,
            "affected_location": payload.location,
            "emergency_type": payload.disaster_type,
            "required_supplies": payload.requested_supplies,
            "quantity": payload.requested_quantity,
            "severity": priority_level,
            "people_affected": payload.people_affected,
            "status": "Pending",
            "priority_score": res_risk.details.get("priority_score", 80),
            "timestamp": now,
            "notes": f"Generated by AI Workflow {run_id}: {payload.description[:120]}",
        }
        state.setdefault("emergency_requests", []).insert(0, new_req)

        create_alert_record(
            state,
            category="Emergency request",
            severity=priority_level,
            location=payload.location,
            description=f"AI Workflow {run_id} staged {priority_level} response plan ({new_req_id}). Human approval pending.",
        )

        plan_record = {
            "workflow_run_id": run_id,
            "created_at": now,
            "status": "Pending Human Approval",
            "request_id": new_req_id,
            "input": payload.model_dump(),
            "priority_score": res_risk.details.get("priority_score", 80),
            "priority_level": priority_level,
            "conflicts_resolved": conflicts_resolved,
            "matched_allocations": res_resource.details.get("matched_allocations", []),
            "route_plan": res_route.details,
            "dispatch_plan": res_logistics.details,
            "steps": [s.model_dump() for s in steps],
            "adk_integration": self.adk_bridge.get_integration_status(),
            "safety_notice": (
                "HUMAN-IN-THE-LOOP REQUIRED: Review proposed inventory allocations, simulated route, "
                "and vehicle assignment before approving dispatch."
            ),
        }
        state.setdefault("pending_plans", {})[run_id] = plan_record
        return plan_record
