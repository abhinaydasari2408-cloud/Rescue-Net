"""Alerts & Notifications management endpoints."""

from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException, Query

from app.services.storage import get_storage

router = APIRouter(prefix="/alerts", tags=["Alerts & Notifications"])


@router.get("")
def list_alerts(
    category: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    only_unread: bool = Query(default=False),
) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    alerts = state.get("alerts", [])
    if category and category != "All":
        alerts = [a for a in alerts if a.get("category") == category]
    if severity and severity != "All":
        alerts = [a for a in alerts if a.get("severity") == severity]
    if only_unread:
        alerts = [a for a in alerts if not a.get("read")]

    unread_count = sum(1 for a in state.get("alerts", []) if not a.get("read"))
    return {"items": alerts, "unread_count": unread_count}


@router.patch("/{alert_id}/read")
def mark_alert_read(alert_id: str) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    for a in state.get("alerts", []):
        if a["alert_id"] == alert_id:
            a["read"] = True
            storage.write_state(state)
            return {"message": "Alert marked as read.", "item": a}
    raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found.")


@router.patch("/{alert_id}/resolve")
def resolve_alert(alert_id: str) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    for a in state.get("alerts", []):
        if a["alert_id"] == alert_id:
            a["resolved"] = True
            a["read"] = True
            storage.write_state(state)
            return {"message": "Alert marked as resolved.", "item": a}
    raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found.")
