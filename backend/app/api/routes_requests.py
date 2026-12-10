"""Emergency Requests CRUD and prioritization endpoints."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException, Query, status

from app.models.schemas import (
    EmergencyRequestCreate,
    EmergencyRequestUpdate,
    RequestStatus,
    SeverityLevel,
)
from app.services.alert_service import create_alert_record
from app.services.storage import get_storage

router = APIRouter(prefix="/requests", tags=["Emergency Requests"])


def compute_priority_score(
    severity: str,
    people_affected: Optional[int],
    quantity: int,
    inventory: list,
) -> int:
    """Calculate 1-100 priority score from severity, urgency/people affected, and supply availability."""
    base = {"Critical": 70, "High": 55, "Medium": 35, "Low": 20}.get(severity, 40)
    pop_bonus = 0
    if people_affected:
        if people_affected >= 3000:
            pop_bonus = 20
        elif people_affected >= 1000:
            pop_bonus = 14
        elif people_affected >= 250:
            pop_bonus = 8
        else:
            pop_bonus = 3

    total_stock = sum(i.get("available_quantity", 0) for i in inventory)
    scarcity_bonus = 8 if total_stock < quantity * 3 else 4
    return min(99, base + pop_bonus + scarcity_bonus)


@router.get("")
def list_requests(
    severity: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    reqs = state.get("emergency_requests", [])
    if severity and severity != "All":
        reqs = [r for r in reqs if r.get("severity") == severity]
    if status_filter and status_filter != "All":
        reqs = [r for r in reqs if r.get("status") == status_filter]
    reqs = sorted(reqs, key=lambda r: r.get("priority_score", 0), reverse=True)
    return {"items": reqs}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_request(payload: EmergencyRequestCreate) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    score = compute_priority_score(
        payload.severity.value,
        payload.people_affected,
        payload.quantity,
        state.get("inventory", []),
    )
    req_id = f"REQ-{uuid.uuid4().hex[:4].upper()}"
    new_req = {
        "request_id": req_id,
        "affected_location": payload.affected_location,
        "emergency_type": payload.emergency_type,
        "required_supplies": payload.required_supplies,
        "quantity": payload.quantity,
        "severity": payload.severity.value,
        "people_affected": payload.people_affected,
        "status": RequestStatus.PENDING.value,
        "priority_score": score,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "notes": payload.notes or "",
    }
    state.setdefault("emergency_requests", []).insert(0, new_req)
    if payload.severity in (SeverityLevel.CRITICAL, SeverityLevel.HIGH):
        create_alert_record(
            state,
            category="Emergency request",
            severity=payload.severity.value,
            location=payload.affected_location,
            description=f"New {payload.severity.value} request {req_id}: {payload.required_supplies} ({payload.quantity}).",
        )
    storage.write_state(state)
    return {"message": "Emergency request created.", "item": new_req}


@router.put("/{request_id}")
def update_request(request_id: str, payload: EmergencyRequestUpdate) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    for req in state.get("emergency_requests", []):
        if req["request_id"] == request_id:
            updates = payload.model_dump(exclude_none=True)
            if "severity" in updates:
                updates["severity"] = updates["severity"].value
            if "status" in updates:
                updates["status"] = updates["status"].value
            req.update(updates)
            req["priority_score"] = compute_priority_score(
                req["severity"],
                req.get("people_affected"),
                req["quantity"],
                state.get("inventory", []),
            )
            storage.write_state(state)
            return {"message": "Request updated.", "item": req}
    raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")


@router.post("/prioritize")
def prioritize_all_requests() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    inv = state.get("inventory", [])
    for req in state.get("emergency_requests", []):
        req["priority_score"] = compute_priority_score(
            req["severity"],
            req.get("people_affected"),
            req["quantity"],
            inv,
        )
    state["emergency_requests"].sort(key=lambda r: r.get("priority_score", 0), reverse=True)
    storage.write_state(state)
    return {"message": "All emergency requests re-prioritized.", "items": state["emergency_requests"]}


@router.post("/{request_id}/status")
def change_request_status(request_id: str, new_status: RequestStatus) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    for req in state.get("emergency_requests", []):
        if req["request_id"] == request_id:
            req["status"] = new_status.value
            storage.write_state(state)
            return {"message": f"Request {request_id} marked {new_status.value}.", "item": req}
    raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")


@router.delete("/{request_id}")
def delete_request(request_id: str) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    reqs = state.get("emergency_requests", [])
    remaining = [r for r in reqs if r["request_id"] != request_id]
    if len(remaining) == len(reqs):
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")
    state["emergency_requests"] = remaining
    storage.write_state(state)
    return {"message": f"Request '{request_id}' deleted."}
