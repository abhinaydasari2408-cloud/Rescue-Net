"""Agent 5: Resource Management Agent."""

from typing import Any, Dict, List

from app.agents.base import BaseRescueAgent
from app.models.schemas import AgentRunResult


class ResourceManagementAgent(BaseRescueAgent):
    agent_id = "resource_agent"
    name = "Resource Management Agent"
    role = "Inventory & Warehouse Allocator"

    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        state = context.get("state", {})
        requested_supplies = context.get("requested_supplies", "Food packets, Drinking water, Medicines")
        requested_qty = int(context.get("requested_quantity") or 150)

        inventory: List[Dict[str, Any]] = state.get("inventory", [])
        warehouses: List[Dict[str, Any]] = state.get("warehouses", [])
        operational_wh = {w["name"] for w in warehouses if w.get("status") == "Operational"}

        terms = [t.strip().lower() for t in requested_supplies.split(",") if t.strip()]
        matched_items: List[Dict[str, Any]] = []
        warehouse_scores: Dict[str, int] = {}

        for item in inventory:
            cat = item.get("category", "").lower()
            name = item.get("product_name", "").lower()
            if any(t in cat or t in name for t in terms) or not terms:
                if item.get("available_quantity", 0) > 0:
                    qty_to_allocate = min(item["available_quantity"], max(20, requested_qty // max(1, len(terms))))
                    matched_items.append(
                        {
                            "item_id": item["id"],
                            "product_name": item["product_name"],
                            "category": item["category"],
                            "warehouse": item["warehouse"],
                            "available_quantity": item["available_quantity"],
                            "proposed_allocation": qty_to_allocate,
                            "unit": item.get("unit", "units"),
                        }
                    )
                    wh = item["warehouse"]
                    bonus = 500 if wh in operational_wh else 0
                    warehouse_scores[wh] = warehouse_scores.get(wh, 0) + item["available_quantity"] + bonus

        # Pick best staging warehouse (prefer Operational warehouses with highest matched stock)
        best_warehouse = "Highland Hub"
        if warehouse_scores:
            best_warehouse = max(warehouse_scores, key=lambda k: warehouse_scores[k])

        summary = (
            f"Identified {len(matched_items)} matching supply item(s); "
            f"recommended staging from '{best_warehouse}'."
        )
        return self.build_result(
            task="Match emergency supply needs with warehouse inventory",
            summary=summary,
            details={
                "recommended_warehouse": best_warehouse,
                "matched_allocations": matched_items[:5],
                "shortage_warnings": [
                    i["product_name"]
                    for i in inventory
                    if i["available_quantity"] <= i["minimum_stock_level"]
                ],
            },
        )
