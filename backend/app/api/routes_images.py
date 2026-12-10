"""Image Intelligence upload, Gemini analysis, and incident persistence endpoints."""

import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

from fastapi import APIRouter, File, Form, UploadFile

from app.core.config import get_settings
from app.core.security import validate_image_upload
from app.models.schemas import SaveAnalyzedIncidentRequest
from app.services.alert_service import create_alert_record
from app.services.gemini_service import analyze_disaster_image
from app.services.storage import get_storage

router = APIRouter(prefix="/images", tags=["Image Intelligence"])


@router.post("/analyze")
async def upload_and_analyze_image(
    file: UploadFile = File(...),
    location: str = Form(...),
    disaster_type: str = Form(...),
) -> Dict[str, Any]:
    content = await validate_image_upload(file)
    settings = get_settings()

    ext = Path(file.filename or "upload.jpg").suffix.lower()
    safe_name = f"{uuid.uuid4().hex[:10]}{ext}"
    saved_path = settings.uploads_dir / safe_name
    saved_path.write_bytes(content)

    image_url = f"/uploads/{safe_name}"
    result = analyze_disaster_image(
        image_path=saved_path,
        filename=file.filename or safe_name,
        image_url=image_url,
        location=location.strip(),
        selected_disaster_type=disaster_type.strip(),
    )

    storage = get_storage()
    state = storage.read_state()
    state.setdefault("disaster_images", []).insert(
        0,
        {
            "image_id": result.analysis_id,
            "filename": result.image_filename,
            "image_url": image_url,
            "location": result.location,
            "disaster_type": result.selected_disaster_type,
            "timestamp": result.timestamp,
        },
    )
    state.setdefault("ai_analysis_results", []).insert(0, result.model_dump())
    state.setdefault("ai_agent_activities", []).insert(
        0,
        {
            "activity_id": f"ACT-{uuid.uuid4().hex[:6].upper()}",
            "agent_id": "image_agent",
            "agent_name": "Image Analysis Agent",
            "role": "Visual Damage & Hazard Inspector",
            "task": f"Analyzed disaster image '{result.image_filename}' at {result.location}",
            "summary": f"{result.detected_disaster_type} ({result.severity_level.value}) [{result.analysis_mode}]",
            "status": "Completed",
            "timestamp": result.timestamp,
        },
    )
    storage.write_state(state)
    return result.model_dump()


@router.post("/save-incident")
def save_analyzed_incident(payload: SaveAnalyzedIncidentRequest) -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    now = datetime.now(timezone.utc).isoformat()
    inc_id = f"INC-{uuid.uuid4().hex[:4].upper()}"
    incident = {
        "id": inc_id,
        "title": f"{payload.detected_disaster_type} — {payload.location}",
        "location": payload.location,
        "disaster_type": payload.detected_disaster_type,
        "severity": payload.severity_level.value,
        "status": "Active",
        "people_affected": payload.people_affected or 350,
        "description": payload.damage_assessment,
        "hazards": payload.identified_hazards,
        "source_analysis_id": payload.analysis_id,
        "timestamp": now,
        "source": "Image Intelligence Submission",
    }
    state.setdefault("emergency_incidents", []).insert(0, incident)

    create_alert_record(
        state,
        category="Infrastructure damage",
        severity=payload.severity_level.value,
        location=payload.location,
        description=f"Saved image intelligence incident {inc_id}: {payload.detected_disaster_type}.",
    )
    storage.write_state(state)
    return {"message": f"Incident {inc_id} saved to emergency system.", "incident": incident}


@router.get("/history")
def get_image_analysis_history() -> Dict[str, Any]:
    storage = get_storage()
    state = storage.read_state()
    return {"items": state.get("ai_analysis_results", [])}
