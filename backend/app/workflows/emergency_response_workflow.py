"""Workflow orchestration for running and human-approving AI emergency response plans."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import HTTPException, status

from app.agents.coordinator import CentralAICoordinator
from app.models.schemas import ApprovePlanInput, EmergencyWorkflowInput
from app.services.alert_service import create_alert_record
from app.services.storage import get_storage


_coordinator = CentralAICoordinator()


def get_coordinator() -> CentralAICoordinator:
    return _coordinator


def run_emergency_response_workflow(payload: EmergencyWorkflowInput) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    plan = _coordinator.execute_emergency_workflow(state, payload)
    state.setdefault("activity_logs", []).insert(
        0,
        {
            "log_id": f"LOG-{uuid.uuid4().hex[:6].upper()}",
            "event": f"Executed 7-agent emergency workflow {plan['workflow_run_id']} for {payload.location}",
            "actor": "Central AI Coordinator",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    storage.write_state(state)
    return plan


def approve_emergency_plan(approval: ApprovePlanInput) -> Dict[str, Any]:
    """
    Human-in-the-loop approval gate:
    Deducts approved inventory quantities, updates request status,
    creates a simulated delivery assignment, and marks vehicle dispatched.
    """
    if not approval.confirm_dispatch:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit human confirmation (confirm_dispatch=true) is required.",
        )

    storage = get_storage()
    state = storage.read_state()
    pending_plans = state.get("pending_plans", {})
    plan = pending_plans.get(approval.workflow_run_id)
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Workflow plan '{approval.workflow_run_id}' not found.",
        )
    if plan.get("status") == "Approved":
        return {"message": "Plan already approved.", "plan": plan}

    now = datetime.now(timezone.utc).isoformat()

    # 1. Deduct matched inventory consistently
    inventory = state.get("inventory", [])
    allocated_summary = []
    for alloc in plan.get("matched_allocations", []):
        for item in inventory:
            if item["id"] == alloc["item_id"]:
                deduct = min(item["available_quantity"], alloc["proposed_allocation"])
                item["available_quantity"] -= deduct
                item["availability_status"] = (
                    "Out of Stock"
                    if item["available_quantity"] == 0
                    else "Low Stock"
                    if item["available_quantity"] <= item["minimum_stock_level"]
                    else "In Stock"
                )
                allocated_summary.append(f"{item['product_name']} ({deduct} {item.get('unit', 'units')})")
                if item["availability_status"] == "Low Stock":
                    create_alert_record(
                        state,
                        category="Critical supply shortage",
                        severity="High",
                        location=item["warehouse"],
                        description=f"{item['product_name']} fell to {item['available_quantity']} {item.get('unit', 'units')} after allocation.",
                    )

    # 2. Update linked emergency request status
    req_id = plan.get("request_id")
    for req in state.get("emergency_requests", []):
        if req["request_id"] == req_id:
            req["status"] = "Allocated"

    # 3. Create Delivery Assignment (simulated tracking)
    dp = plan.get("dispatch_plan", {})
    delivery_id = f"DEL-{uuid.uuid4().hex[:4].upper()}"
    new_delivery = {
        "delivery_id": delivery_id,
        "vehicle_id": dp.get("vehicle_id", "TRK-03"),
        "driver_name": dp.get("driver_name", "Elena Rostova (Sample)"),
        "starting_point": dp.get("starting_point", "Highland Hub"),
        "destination": dp.get("destination", plan["input"]["location"]),
        "assigned_supplies": ", ".join(allocated_summary) or dp.get("assigned_supplies", "Relief Supplies"),
        "status": "Approved",
        "estimated_arrival": dp.get("estimated_arrival", "35 mins (Simulated)"),
        "completion_time": None,
        "created_at": now,
        "route_path": dp.get("route_nodes", []),
        "history": [
            {
                "status": "Approved",
                "timestamp": now,
                "note": f"Human-approved by {approval.approved_by} from {approval.workflow_run_id}",
            }
        ],
    }
    state.setdefault("delivery_assignments", []).insert(0, new_delivery)

    # 4. Update vehicle status
    for v in state.get("vehicles", []):
        if v["vehicle_id"] == new_delivery["vehicle_id"]:
            v["status"] = "Dispatched"

    plan["status"] = "Approved"
    plan["approved_by"] = approval.approved_by
    plan["approved_at"] = now
    plan["created_delivery_id"] = delivery_id

    state.setdefault("activity_logs", []).insert(
        0,
        {
            "log_id": f"LOG-{uuid.uuid4().hex[:6].upper()}",
            "event": f"Human approved {approval.workflow_run_id} -> created delivery {delivery_id}",
            "actor": approval.approved_by,
            "timestamp": now,
        },
    )
    storage.write_state(state)

    return {
        "message": f"Plan {approval.workflow_run_id} approved and delivery {delivery_id} created.",
        "plan": plan,
        "delivery": new_delivery,
    }
