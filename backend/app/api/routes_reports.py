"""Reports, analytics, and CSV export endpoints."""

import csv
import io
from datetime import datetime
from typing import Any, Dict, Optional

from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse

from app.services.storage import get_storage

router = APIRouter(prefix="/reports", tags=["Reports & Analytics"])


def _within_dates(ts: str, start_date: Optional[str], end_date: Optional[str]) -> bool:
    if not ts or (not start_date and not end_date):
        return True
    try:
        dt = datetime.fromisoformat(ts.replace("Z", "+00:00")).date()
        if start_date and dt < datetime.fromisoformat(start_date).date():
            return False
        if end_date and dt > datetime.fromisoformat(end_date).date():
            return False
    except Exception:
        return True
    return True


@router.get("/summary")
def get_reports_summary(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()

    requests = [
        r for r in state.get("emergency_requests", [])
        if _within_dates(r.get("timestamp", ""), start_date, end_date)
    ]
    deliveries = [
        d for d in state.get("delivery_assignments", [])
        if _within_dates(d.get("created_at", ""), start_date, end_date)
    ]
    activities = [
        a for a in state.get("ai_agent_activities", [])
        if _within_dates(a.get("timestamp", ""), start_date, end_date)
    ]
    inventory = state.get("inventory", [])

    total_allocated_requests = sum(
        r.get("quantity", 0) for r in requests if r.get("status") in ("Allocated", "Fulfilled")
    )
    delivered_count = sum(1 for d in deliveries if d.get("status") == "Delivered")
    completion_rate = round((delivered_count / len(deliveries)) * 100, 1) if deliveries else 0.0

    # Compute average response time only from deliveries that have both created_at and completion_time
    durations_mins = []
    for d in deliveries:
        if d.get("created_at") and d.get("completion_time"):
            try:
                t1 = datetime.fromisoformat(d["created_at"].replace("Z", "+00:00"))
                t2 = datetime.fromisoformat(d["completion_time"].replace("Z", "+00:00"))
                durations_mins.append(max(1, round((t2 - t1).total_seconds() / 60)))
            except Exception:
                pass
    avg_response_mins = round(sum(durations_mins) / len(durations_mins), 1) if durations_mins else None

    sev_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
    for r in requests:
        sev = r.get("severity", "Medium")
        if sev in sev_counts:
            sev_counts[sev] += 1

    warehouse_totals: Dict[str, int] = {}
    for i in inventory:
        wh = i["warehouse"]
        warehouse_totals[wh] = warehouse_totals.get(wh, 0) + i["available_quantity"]

    agent_counts: Dict[str, int] = {}
    for a in activities:
        name = a.get("agent_name", "Agent")
        agent_counts[name] = agent_counts.get(name, 0) + 1

    return {
        "data_label": "Sample Operational Metrics (Computed from recorded scenario state)",
        "metrics": {
            "total_requests": len(requests),
            "total_supplies_allocated": total_allocated_requests,
            "delivery_completion_rate_pct": completion_rate,
            "average_response_time_mins": avg_response_mins,
            "total_agent_actions": len(activities),
        },
        "severity_distribution": [{"severity": k, "count": v} for k, v in sev_counts.items()],
        "warehouse_analysis": [
            {"warehouse": k, "total_units": v} for k, v in warehouse_totals.items()
        ],
        "agent_statistics": [
            {"agent": k, "actions": v} for k, v in agent_counts.items()
        ],
    }


@router.get("/export-csv")
def export_report_csv() -> StreamingResponse:
    storage = get_storage()
    state = storage.read_state()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Section", "ID", "Location / Origin", "Details / Supplies", "Severity / Status", "Quantity", "Timestamp"])

    for r in state.get("emergency_requests", []):
        writer.writerow([
            "Emergency Request (Sample)",
            r["request_id"],
            r["affected_location"],
            r["required_supplies"],
            f"{r['severity']} / {r['status']}",
            r["quantity"],
            r["timestamp"],
        ])

    for d in state.get("delivery_assignments", []):
        writer.writerow([
            "Delivery (Sample)",
            d["delivery_id"],
            f"{d['starting_point']} -> {d['destination']}",
            d["assigned_supplies"],
            d["status"],
            d["vehicle_id"],
            d["created_at"],
        ])

    for i in state.get("inventory", []):
        writer.writerow([
            "Inventory (Sample)",
            i["id"],
            i["warehouse"],
            i["product_name"],
            i["availability_status"],
            i["available_quantity"],
            "",
        ])

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=rescuenet-ai-report.csv"},
    )
