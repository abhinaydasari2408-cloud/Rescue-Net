"""Graph-based Dijkstra route optimization service with blocked-road & hazard avoidance."""

import heapq
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import get_settings
from app.services.seed_data import GRAPH_EDGES, GRAPH_NODES


def _build_adjacency(
    blocked_roads: List[str],
    hazard_locations: List[str],
    exclude_edge: Optional[Tuple[str, str]] = None,
) -> Dict[str, List[Tuple[str, float, str, bool]]]:
    """Build adjacency list avoiding blocked roads and penalizing hazard zones."""
    blocked_lower = {r.strip().lower() for r in blocked_roads if r.strip()}
    hazard_lower = {h.strip().lower() for h in hazard_locations if h.strip()}

    adj: Dict[str, List[Tuple[str, float, str, bool]]] = {n: [] for n in GRAPH_NODES}
    for a, b, dist, road_name in GRAPH_EDGES:
        if road_name.lower() in blocked_lower:
            continue
        if exclude_edge and ((a, b) == exclude_edge or (b, a) == exclude_edge):
            continue

        # Penalize edges touching hazard nodes so Dijkstra prefers safe corridors
        touches_hazard = (a.lower() in hazard_lower) or (b.lower() in hazard_lower)
        effective_cost = dist * (1.85 if touches_hazard else 1.0)
        adj[a].append((b, effective_cost, road_name, touches_hazard))
        adj[b].append((a, effective_cost, road_name, touches_hazard))
    return adj


def _dijkstra(
    start: str,
    goal: str,
    adj: Dict[str, List[Tuple[str, float, str, bool]]],
) -> Optional[Dict[str, Any]]:
    if start not in adj or goal not in adj:
        return None
    pq: List[Tuple[float, str, List[str], List[str], float, bool]] = [
        (0.0, start, [start], [], 0.0, False)
    ]
    visited: Dict[str, float] = {}

    while pq:
        cost, node, path, roads, raw_dist, any_hazard = heapq.heappop(pq)
        if node == goal:
            return {
                "nodes": path,
                "roads": roads,
                "distance_km": round(raw_dist, 1),
                "effective_cost": round(cost, 1),
                "touches_hazard": any_hazard,
            }
        if node in visited and visited[node] <= cost:
            continue
        visited[node] = cost

        for nxt, eff_cost, road_name, edge_hazard in adj[node]:
            next_cost = cost + eff_cost
            if nxt in visited and visited[nxt] <= next_cost:
                continue
            # Recover actual physical distance from GRAPH_EDGES
            phys_dist = next(
                d for a, b, d, r in GRAPH_EDGES if r == road_name
            )
            heapq.heappush(
                pq,
                (
                    next_cost,
                    nxt,
                    path + [nxt],
                    roads + [road_name],
                    raw_dist + phys_dist,
                    any_hazard or edge_hazard,
                ),
            )
    return None


def compute_safe_routes(
    starting_warehouse: str,
    destination: str,
    blocked_roads: List[str],
    hazard_locations: List[str],
    vehicle_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Compute primary recommended route and an alternative route using Dijkstra's algorithm.
    Clearly labels simulation calculations and requires human/field verification before dispatch.
    """
    settings = get_settings()
    adj = _build_adjacency(blocked_roads, hazard_locations)
    primary = _dijkstra(starting_warehouse, destination, adj)

    if not primary:
        return {
            "found": False,
            "starting_warehouse": starting_warehouse,
            "destination": destination,
            "vehicle_id": vehicle_id,
            "recommended_route": None,
            "alternative_route": None,
            "risk_level": "Critical",
            "routing_mode": "graph_simulation",
            "safety_notice": (
                "No open corridor found avoiding all blocked segments. "
                "Human reconnaissance and alternate staging required before dispatch."
            ),
        }

    # Find alternative route by temporarily removing the middle/first edge of primary path
    alternative = None
    if len(primary["nodes"]) >= 2:
        for i in range(len(primary["nodes"]) - 1):
            excluded = (primary["nodes"][i], primary["nodes"][i + 1])
            alt_adj = _build_adjacency(blocked_roads, hazard_locations, exclude_edge=excluded)
            candidate = _dijkstra(starting_warehouse, destination, alt_adj)
            if candidate and candidate["nodes"] != primary["nodes"]:
                alternative = candidate
                break

    def _enrich(route: Dict[str, Any]) -> Dict[str, Any]:
        # Average emergency convoy speed ~32 km/h in disaster conditions
        minutes = max(8, round((route["distance_km"] / 32.0) * 60))
        coords = [
            {"name": n, "lat": GRAPH_NODES[n]["lat"], "lng": GRAPH_NODES[n]["lng"]}
            for n in route["nodes"]
        ]
        return {
            **route,
            "estimated_duration_mins": minutes,
            "coordinates": coords,
        }

    enriched_primary = _enrich(primary)
    enriched_alt = _enrich(alternative) if alternative else None

    if enriched_primary["touches_hazard"]:
        risk_level = "High"
    elif blocked_roads:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    return {
        "found": True,
        "starting_warehouse": starting_warehouse,
        "destination": destination,
        "vehicle_id": vehicle_id,
        "recommended_route": enriched_primary,
        "alternative_route": enriched_alt,
        "estimated_distance_km": enriched_primary["distance_km"],
        "estimated_duration_mins": enriched_primary["estimated_duration_mins"],
        "risk_level": risk_level,
        "avoided_blocked_roads": blocked_roads,
        "routing_mode": "google_maps_api" if settings.is_maps_configured else "graph_simulation",
        "safety_notice": (
            "Simulated graph-based route calculation. Road passability and hazard clearance "
            "must be verified with field teams before real-world vehicle dispatch."
        ),
    }
