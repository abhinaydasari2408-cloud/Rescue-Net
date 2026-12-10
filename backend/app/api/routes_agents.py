"""Multi-agent AI center and automated emergency workflow endpoints."""

from typing import Any, Dict

from fastapi import APIRouter

from app.models.schemas import ApprovePlanInput, EmergencyWorkflowInput
from app.services.storage import get_storage
from app.workflows.emergency_response_workflow import (
    approve_emergency_plan,
    get_coordinator,
    run_emergency_response_workflow,
)

router = APIRouter(tags=["AI Agents & Workflow"])


@router.get("/agents")
def get_agents_status() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    coordinator = get_coordinator()
    return {
        "agents": coordinator.get_agent_roster(state),
        "adk_integration": coordinator.adk_bridge.get_integration_status(),
        "adk_topology": coordinator.adk_bridge.build_adk_agent_specs(),
    }


@router.get("/agents/activities")
def get_agent_activities() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    return {"activities": state.get("ai_agent_activities", [])}


@router.post("/workflow/run-emergency-response")
def trigger_emergency_workflow(payload: EmergencyWorkflowInput) -> Dict[str, Any]:
    return run_emergency_response_workflow(payload)


@router.post("/workflow/approve-plan")
def approve_workflow_plan(payload: ApprovePlanInput) -> Dict[str, Any]:
    return approve_emergency_plan(payload)


@router.get("/workflow/plans")
def list_workflow_plans() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    plans = list(state.get("pending_plans", {}).values())
    plans.sort(key=lambda p: p.get("created_at", ""), reverse=True)
    return {"plans": plans}
