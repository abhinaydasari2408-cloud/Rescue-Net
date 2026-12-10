"""Inventory, warehouses, suppliers, and resource allocation endpoints."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException, Query, status

from app.models.schemas import (
    InventoryAllocationRequest,
    InventoryCreate,
    InventoryUpdate,
)
from app.services.alert_service import create_alert_record
from app.services.storage import get_storage

router = APIRouter(prefix="/inventory", tags=["Supply Management"])


def _compute_status(qty: int, minimum: int) -> str:
    if qty <= 0:
        return "Out of Stock"
    if qty <= minimum:
        return "Low Stock"
    return "In Stock"


@router.get("")
def list_inventory(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    items = state.get("inventory", [])

    if category and category != "All":
        items = [i for i in items if i.get("category", "").lower() == category.lower()]
    if search:
        q = search.strip().lower()
        items = [
            i
            for i in items
            if q in i.get("product_name", "").lower()
            or q in i.get("warehouse", "").lower()
            or q in i.get("category", "").lower()
        ]

    low_stock_count = sum(
        1 for i in state.get("inventory", []) if i["available_quantity"] <= i["minimum_stock_level"]
    )
    return {
        "items": items,
        "warehouses": state.get("warehouses", []),
        "suppliers": state.get("suppliers", []),
        "low_stock_count": low_stock_count,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def add_inventory_item(payload: InventoryCreate) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    new_item = {
        "id": f"INV-{uuid.uuid4().hex[:4].upper()}",
        "product_name": payload.product_name,
        "category": payload.category,
        "available_quantity": payload.available_quantity,
        "unit": payload.unit,
        "warehouse": payload.warehouse,
        "location": payload.location,
        "minimum_stock_level": payload.minimum_stock_level,
        "availability_status": _compute_status(
            payload.available_quantity, payload.minimum_stock_level
        ),
    }
    state.setdefault("inventory", []).insert(0, new_item)
    storage.write_state(state)
    return {"message": "Inventory item added.", "item": new_item}


@router.put("/{item_id}")
def update_inventory_item(item_id: str, payload: InventoryUpdate) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    for item in state.get("inventory", []):
        if item["id"] == item_id:
            updates = payload.model_dump(exclude_none=True)
            item.update(updates)
            item["availability_status"] = _compute_status(
                item["available_quantity"], item["minimum_stock_level"]
            )
            storage.write_state(state)
            return {"message": "Inventory updated.", "item": item}
    raise HTTPException(status_code=404, detail=f"Inventory item '{item_id}' not found.")


@router.delete("/{item_id}")
def delete_inventory_item(item_id: str) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    items = state.get("inventory", [])
    remaining = [i for i in items if i["id"] != item_id]
    if len(remaining) == len(items):
        raise HTTPException(status_code=404, detail=f"Inventory item '{item_id}' not found.")
    state["inventory"] = remaining
    storage.write_state(state)
    return {"message": f"Inventory item '{item_id}' deleted."}


@router.post("/allocate")
def allocate_inventory(payload: InventoryAllocationRequest) -> Dict[str, Any]:
    if not payload.human_approved:
        raise HTTPException(
            status_code=400,
            detail="Human approval flag is required before allocating supplies.",
        )
    storage = get_storage()
    state = storage.read_state()
    target = next((i for i in state.get("inventory", []) if i["id"] == payload.item_id), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Inventory item '{payload.item_id}' not found.")
    if payload.quantity > target["available_quantity"]:
        raise HTTPException(
            status_code=400,
            detail=f"Requested {payload.quantity} exceeds available quantity ({target['available_quantity']}).",
        )

    target["available_quantity"] -= payload.quantity
    target["availability_status"] = _compute_status(
        target["available_quantity"], target["minimum_stock_level"]
    )

    if payload.request_id:
        for req in state.get("emergency_requests", []):
            if req["request_id"] == payload.request_id:
                req["status"] = "Allocated"

    if target["availability_status"] in ("Low Stock", "Out of Stock"):
        create_alert_record(
            state,
            category="Critical supply shortage",
            severity="High",
            location=target["warehouse"],
            description=f"{target['product_name']} is {target['availability_status']} ({target['available_quantity']} {target.get('unit', 'units')} left).",
        )

    state.setdefault("activity_logs", []).insert(
        0,
        {
            "log_id": f"LOG-{uuid.uuid4().hex[:6].upper()}",
            "event": f"Allocated {payload.quantity} {target.get('unit', 'units')} of {target['product_name']}",
            "actor": "Operations Lead",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    storage.write_state(state)
    return {"message": "Supply allocation confirmed.", "item": target}
