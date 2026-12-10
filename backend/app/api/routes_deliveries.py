"""Delivery tracking and vehicle fleet endpoints."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, HTTPException, status

from app.models.schemas import DeliveryCreate, DeliveryStatus, DeliveryStatusUpdate
from app.services.alert_service import create_alert_record
from app.services.seed_data import GRAPH_NODES
from app.services.storage import get_storage

router = APIRouter(prefix="/deliveries", tags=["Delivery Tracking"])


@router.get("")
def list_deliveries() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    return {
        "items": state.get("delivery_assignments", []),
        "vehicles": state.get("vehicles", []),
        "simulated_notice": "Vehicle positions and ETAs are simulated for demonstration.",
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_delivery(payload: DeliveryCreate) -> Dict[str, Any]:
    if not payload.human_approved:
        raise HTTPException(
            status_code=400,
            detail="Human approval is required before creating a relief delivery.",
        )
    storage = get_storage()
    state = storage.read_state()
    now = datetime.now(timezone.utc).isoformat()
    delivery_id = f"DEL-{uuid.uuid4().hex[:4].upper()}"

    route_path = [payload.starting_point, payload.destination]
    if payload.route_id:
        matched_route = next(
            (r for r in state.get("routes", []) if r.get("route_id") == payload.route_id),
            None,
        )
        if matched_route:
            route_path = matched_route.get("recommended_nodes", route_path)

    new_delivery = {
        "delivery_id": delivery_id,
        "vehicle_id": payload.vehicle_id,
        "driver_name": payload.driver_name,
        "starting_point": payload.starting_point,
        "destination": payload.destination,
        "assigned_supplies": payload.assigned_supplies,
        "status": DeliveryStatus.APPROVED.value,
        "estimated_arrival": payload.estimated_arrival,
        "completion_time": None,
        "created_at": now,
        "route_path": route_path,
        "history": [
            {
                "status": DeliveryStatus.APPROVED.value,
                "timestamp": now,
                "note": "Approved for simulated dispatch",
            }
        ],
    }
    state.setdefault("delivery_assignments", []).insert(0, new_delivery)
    for v in state.get("vehicles", []):
        if v["vehicle_id"] == payload.vehicle_id:
            v["status"] = "Dispatched"
    if payload.request_id:
        for req in state.get("emergency_requests", []):
            if req["request_id"] == payload.request_id:
                req["status"] = "Allocated"

    storage.write_state(state)
    return {"message": f"Delivery {delivery_id} created.", "item": new_delivery}


@router.patch("/{delivery_id}/status")
def update_delivery_status(delivery_id: str, payload: DeliveryStatusUpdate) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    now = datetime.now(timezone.utc).isoformat()

    for d in state.get("delivery_assignments", []):
        if d["delivery_id"] == delivery_id:
            d["status"] = payload.status.value
            if payload.status == DeliveryStatus.DELIVERED:
                d["completion_time"] = now
                d["estimated_arrival"] = "Arrived"
            elif payload.status == DeliveryStatus.DELAYED:
                create_alert_record(
                    state,
                    category="Delivery delay",
                    severity="High",
                    location=d["destination"],
                    description=f"Delivery {delivery_id} ({d['vehicle_id']}) marked Delayed: {payload.note or 'Route obstruction'}",
                )

            d.setdefault("history", []).append(
                {
                    "status": payload.status.value,
                    "timestamp": now,
                    "note": payload.note or f"Status updated to {payload.status.value}",
                }
            )

            # Sync simulated vehicle status & approximate coordinate
            for v in state.get("vehicles", []):
                if v["vehicle_id"] == d["vehicle_id"]:
                    if payload.status in (DeliveryStatus.DELIVERED, DeliveryStatus.CANCELLED):
                        v["status"] = "Available"
                        dest_node = GRAPH_NODES.get(d["destination"])
                        if dest_node and payload.status == DeliveryStatus.DELIVERED:
                            v["lat"] = dest_node["lat"]
                            v["lng"] = dest_node["lng"]
                    elif payload.status == DeliveryStatus.IN_TRANSIT:
                        v["status"] = "In Transit"
                        dest_node = GRAPH_NODES.get(d["destination"])
                        start_node = GRAPH_NODES.get(d["starting_point"])
                        if dest_node and start_node:
                            v["lat"] = round((start_node["lat"] + dest_node["lat"]) / 2, 4)
                            v["lng"] = round((start_node["lng"] + dest_node["lng"]) / 2, 4)
                    elif payload.status == DeliveryStatus.DISPATCHED:
                        v["status"] = "Dispatched"

            storage.write_state(state)
            return {"message": f"Delivery {delivery_id} updated to {payload.status.value}.", "item": d}

    raise HTTPException(status_code=404, detail=f"Delivery '{delivery_id}' not found.")
