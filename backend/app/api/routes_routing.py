"""Route optimization endpoints."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter

from app.models.schemas import RouteOptimizeInput
from app.services.route_solver import compute_safe_routes
from app.services.seed_data import GRAPH_EDGES, GRAPH_NODES
from app.services.storage import get_storage

router = APIRouter(prefix="/routes", tags=["Route Optimization"])


@router.get("/nodes")
def get_routing_options() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    warehouses = [w["name"] for w in state.get("warehouses", [])]
    destinations = [
        name for name, meta in GRAPH_NODES.items() if meta["type"] != "waypoint"
    ]
    all_roads = sorted({r for _, _, _, r in GRAPH_EDGES})
    default_blocked = [b["road_name"] for b in state.get("blocked_roads", [])]
    return {
        "warehouses": warehouses,
        "destinations": destinations,
        "roads": all_roads,
        "active_blocked_roads": default_blocked,
        "vehicles": state.get("vehicles", []),
    }


@router.post("/optimize")
def optimize_route(payload: RouteOptimizeInput) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()

    blocked = payload.blocked_roads or [b["road_name"] for b in state.get("blocked_roads", [])]
    result = compute_safe_routes(
        starting_warehouse=payload.starting_warehouse,
        destination=payload.destination,
        blocked_roads=blocked,
        hazard_locations=payload.hazard_locations,
        vehicle_id=payload.vehicle_id,
    )

    if result.get("found"):
        route_rec = {
            "route_id": f"RTE-{uuid.uuid4().hex[:5].upper()}",
            "starting_warehouse": payload.starting_warehouse,
            "destination": payload.destination,
            "vehicle_id": payload.vehicle_id,
            "recommended_nodes": result["recommended_route"]["nodes"],
            "distance_km": result["estimated_distance_km"],
            "duration_mins": result["estimated_duration_mins"],
            "risk_level": result["risk_level"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        state.setdefault("routes", []).insert(0, route_rec)
        state["routes"] = state["routes"][:25]
        storage.write_state(state)
        result["route_id"] = route_rec["route_id"]

    return result
