"""Dashboard overview, scenario switching, demo loader, and disaster map endpoints."""

from typing import Any, Dict, List
from fastapi import APIRouter

from app.models.schemas import ScenarioSwitchInput
from app.services.seed_data import GRAPH_EDGES, GRAPH_NODES, SCENARIO_META
from app.services.storage import get_storage

router = APIRouter(tags=["Dashboard & Map"])


@router.get("/scenarios")
def list_scenarios() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    return {
        "active_scenario": state.get("active_scenario", "severe_flooding"),
        "scenarios": list(SCENARIO_META.values()),
    }


@router.post("/scenarios/switch")
def switch_scenario(payload: ScenarioSwitchInput) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.reset_to_scenario(payload.scenario.value)
    return {
        "message": f"Switched to {SCENARIO_META[payload.scenario.value]['label']} scenario.",
        "active_scenario": state["active_scenario"],
    }


@router.post("/scenarios/load-demo")
def load_demo_scenario() -> Dict[str, Any]:
    """Load the flagship Severe Flooding demonstration scenario with rich sample incident."""
    storage = get_storage()
    state = storage.reset_to_scenario("severe_flooding")
    return {
        "message": "Loaded Severe Flooding demonstration scenario.",
        "active_scenario": state["active_scenario"],
        "scenario_meta": SCENARIO_META["severe_flooding"],
    }


@router.get("/dashboard/overview")
def get_dashboard_overview() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    scenario_id = state.get("active_scenario", "severe_flooding")
    meta = SCENARIO_META.get(scenario_id, SCENARIO_META["severe_flooding"])

    incidents = state.get("emergency_incidents", [])
    requests = state.get("emergency_requests", [])
    inventory = state.get("inventory", [])
    deliveries = state.get("delivery_assignments", [])
    alerts = state.get("alerts", [])
    activities = state.get("ai_agent_activities", [])
    vehicles = state.get("vehicles", [])

    total_supplies = sum(i.get("available_quantity", 0) for i in inventory)
    active_vehicles = sum(1 for v in vehicles if v.get("status") in ("In Transit", "Dispatched"))
    completed_deliveries = sum(1 for d in deliveries if d.get("status") == "Delivered")
    pending_deliveries = sum(
        1 for d in deliveries if d.get("status") in ("Pending", "Approved", "Dispatched", "In Transit", "Delayed")
    )
    critical_requests = sum(1 for r in requests if r.get("severity") == "Critical" and r.get("status") != "Fulfilled")
    affected_locations = len({inc.get("location") for inc in incidents} | {r.get("affected_location") for r in requests})

    severity_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
    for req in requests:
        sev = req.get("severity", "Medium")
        if sev in severity_counts:
            severity_counts[sev] += 1

    delivery_status_counts: Dict[str, int] = {}
    for d in deliveries:
        st = d.get("status", "Pending")
        delivery_status_counts[st] = delivery_status_counts.get(st, 0) + 1

    return {
        "scenario": meta,
        "data_notice": "Demonstration scenario data — vehicle positions & telemetry are simulated unless external APIs are configured.",
        "kpis": {
            "total_active_emergencies": len(incidents),
            "affected_locations": affected_locations,
            "critical_emergency_requests": critical_requests,
            "available_relief_supplies": total_supplies,
            "active_delivery_vehicles": active_vehicles,
            "completed_deliveries": completed_deliveries,
            "pending_deliveries": pending_deliveries,
            "ai_agents_online": 8,  # 7 specialized agents + 1 Central Coordinator
        },
        "charts": {
            "severity_distribution": [
                {"name": k, "count": v} for k, v in severity_counts.items()
            ],
            "supply_availability": [
                {
                    "category": item["category"],
                    "available": item["available_quantity"],
                    "minimum": item["minimum_stock_level"],
                }
                for item in inventory
            ],
            "delivery_status": [
                {"status": k, "count": v} for k, v in delivery_status_counts.items()
            ],
        },
        "recent_alerts": alerts[:5],
        "recent_agent_activities": activities[:6],
        "active_deliveries": deliveries[:5],
        "priority_requests": sorted(
            requests, key=lambda r: r.get("priority_score", 0), reverse=True
        )[:5],
    }


@router.get("/map/data")
def get_map_data() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    scenario_id = state.get("active_scenario", "severe_flooding")

    markers: List[Dict[str, Any]] = []
    for name, node in GRAPH_NODES.items():
        if node["type"] == "waypoint":
            continue
        markers.append(
            {
                "id": name,
                "name": name,
                "category": node["type"],
                "lat": node["lat"],
                "lng": node["lng"],
                "severity": node.get("severity", "Medium"),
                "details": {
                    k: v for k, v in node.items() if k not in ("id", "type", "lat", "lng")
                },
            }
        )

    # Active emergency locations from incidents
    for inc in state.get("emergency_incidents", []):
        node = GRAPH_NODES.get(inc.get("location"))
        if node:
            markers.append(
                {
                    "id": inc["id"],
                    "name": inc["title"],
                    "category": "active_emergency",
                    "lat": node["lat"] + 0.0025,
                    "lng": node["lng"] + 0.0025,
                    "severity": inc.get("severity", "High"),
                    "details": {
                        "location": inc["location"],
                        "disaster_type": inc["disaster_type"],
                        "people_affected": inc.get("people_affected"),
                        "description": inc.get("description"),
                    },
                }
            )

    # Simulated delivery vehicles
    for v in state.get("vehicles", []):
        markers.append(
            {
                "id": v["vehicle_id"],
                "name": f"{v['vehicle_id']} — {v['type']}",
                "category": "vehicle",
                "lat": v["lat"],
                "lng": v["lng"],
                "severity": "Low",
                "details": {
                    "driver_name": v["driver_name"],
                    "status": v["status"],
                    "base": v["base"],
                    "telemetry_note": "Simulated position (not live GPS)",
                },
            }
        )

    # Blocked roads
    for blk in state.get("blocked_roads", []):
        markers.append(
            {
                "id": blk["id"],
                "name": f"Blocked: {blk['road_name']}",
                "category": "blocked_road",
                "lat": blk["lat"],
                "lng": blk["lng"],
                "severity": blk.get("severity", "Critical"),
                "details": {
                    "road_name": blk["road_name"],
                    "reason": blk["reason"],
                    "from_node": blk["from_node"],
                    "to_node": blk["to_node"],
                },
            }
        )

    # Delivery routes for polylines
    route_polylines = []
    for d in state.get("delivery_assignments", []):
        nodes = d.get("route_path", [])
        coords = [
            [GRAPH_NODES[n]["lat"], GRAPH_NODES[n]["lng"]]
            for n in nodes
            if n in GRAPH_NODES
        ]
        if len(coords) >= 2:
            route_polylines.append(
                {
                    "delivery_id": d["delivery_id"],
                    "vehicle_id": d["vehicle_id"],
                    "status": d["status"],
                    "coordinates": coords,
                }
            )

    road_segments = [
        {
            "road_name": road_name,
            "from_coord": [GRAPH_NODES[a]["lat"], GRAPH_NODES[a]["lng"]],
            "to_coord": [GRAPH_NODES[b]["lat"], GRAPH_NODES[b]["lng"]],
            "blocked": any(blk["road_name"] == road_name for blk in state.get("blocked_roads", [])),
        }
        for a, b, _dist, road_name in GRAPH_EDGES
    ]

    return {
        "scenario": SCENARIO_META.get(scenario_id, SCENARIO_META["severe_flooding"]),
        "center": [13.085, 80.252],
        "simulated_notice": "All map coordinates, vehicle markers, and routes shown here are demonstration sample data, not live GPS telemetry.",
        "markers": markers,
        "routes": route_polylines,
        "road_segments": road_segments,
    }
