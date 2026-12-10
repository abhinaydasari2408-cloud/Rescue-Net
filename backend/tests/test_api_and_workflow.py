"""End-to-end API & multi-agent workflow tests for RescueNet AI."""

import io
import os
import sys
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app  # noqa: E402

client = TestClient(app)


def test_health_and_scenarios():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    res_demo = client.post("/api/scenarios/load-demo")
    assert res_demo.status_code == 200
    assert res_demo.json()["active_scenario"] == "severe_flooding"

    res_dash = client.get("/api/dashboard/overview")
    assert res_dash.status_code == 200
    data = res_dash.json()
    assert data["kpis"]["ai_agents_online"] == 8
    assert data["kpis"]["total_active_emergencies"] >= 1


def test_image_upload_validation_and_demo_analysis():
    # Reject non-image file extension
    bad = client.post(
        "/api/images/analyze",
        files={"file": ("malware.txt", b"not an image", "text/plain")},
        data={"location": "Rivergate North", "disaster_type": "Flood"},
    )
    assert bad.status_code == 400

    # Accept valid PNG image
    img = Image.new("RGB", (64, 64), color=(30, 120, 200))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    ok = client.post(
        "/api/images/analyze",
        files={"file": ("flood_zone.png", buf.read(), "image/png")},
        data={"location": "Rivergate North", "disaster_type": "Flood"},
    )
    assert ok.status_code == 200
    body = ok.json()
    assert body["analysis_mode"] == "demo_simulated"
    assert body["confidence_percent"] is None
    assert "DEMONSTRATION MODE" in body["disclaimer"]

    save_res = client.post(
        "/api/images/save-incident",
        json={
            "analysis_id": body["analysis_id"],
            "location": body["location"],
            "detected_disaster_type": body["detected_disaster_type"],
            "severity_level": body["severity_level"],
            "damage_assessment": body["damage_assessment"],
            "identified_hazards": body["identified_hazards"],
            "people_affected": 500,
        },
    )
    assert save_res.status_code == 200


def test_multi_agent_workflow_and_human_approval():
    client.post("/api/scenarios/load-demo")
    inv_before = client.get("/api/inventory").json()["items"]
    total_before = sum(i["available_quantity"] for i in inv_before)

    wf = client.post(
        "/api/workflow/run-emergency-response",
        json={
            "location": "Rivergate North",
            "disaster_type": "Flood",
            "description": "Levee overflow flooding 4800 residents; water & food needed.",
            "people_affected": 4800,
            "requested_supplies": "Food packets, Drinking water, Medicines",
            "requested_quantity": 180,
        },
    )
    assert wf.status_code == 200
    plan = wf.json()
    assert plan["status"] == "Pending Human Approval"
    assert len(plan["steps"]) == 8  # 7 specialized agents + Central Coordinator

    # Inventory must NOT be deducted before human approval
    inv_mid = client.get("/api/inventory").json()["items"]
    assert sum(i["available_quantity"] for i in inv_mid) == total_before

    # Approve plan
    app_res = client.post(
        "/api/workflow/approve-plan",
        json={"workflow_run_id": plan["workflow_run_id"], "confirm_dispatch": True},
    )
    assert app_res.status_code == 200
    approved = app_res.json()
    assert approved["plan"]["status"] == "Approved"
    assert approved["delivery"]["delivery_id"].startswith("DEL-")

    # Inventory IS deducted after human approval
    inv_after = client.get("/api/inventory").json()["items"]
    assert sum(i["available_quantity"] for i in inv_after) < total_before


def test_route_optimization_avoids_blocked_roads():
    res = client.post(
        "/api/routes/optimize",
        json={
            "starting_warehouse": "Central Depot",
            "destination": "Rivergate North",
            "blocked_roads": ["Old River Bridge", "Coastal Levee Rd"],
            "hazard_locations": [],
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["found"] is True
    assert "Old River Bridge" not in data["recommended_route"]["roads"]
    assert "Coastal Levee Rd" not in data["recommended_route"]["roads"]
    assert "verified" in data["safety_notice"].lower()


def test_reports_and_csv_export():
    summary = client.get("/api/reports/summary")
    assert summary.status_code == 200
    assert "metrics" in summary.json()

    csv_res = client.get("/api/reports/export-csv")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
