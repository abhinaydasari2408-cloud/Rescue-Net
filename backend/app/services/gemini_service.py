"""Gemini Vision Image Intelligence Service with clearly labeled simulation fallback."""

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

from PIL import Image

from app.core.config import get_settings
from app.models.schemas import ImageAnalysisResult, SeverityLevel


def _build_demo_analysis(
    analysis_id: str,
    filename: str,
    image_url: str,
    location: str,
    selected_disaster_type: str,
    width: int,
    height: int,
) -> ImageAnalysisResult:
    """
    Deterministic demonstration analysis when GEMINI_API_KEY is not configured.
    Explicitly marked as demo_simulated so it is never presented as real AI vision detection.
    """
    dt = selected_disaster_type.lower()
    if "flood" in dt:
        detected = "Flash Flooding & Road Inundation"
        severity = SeverityLevel.CRITICAL
        hazards = [
            "Standing floodwater obstructing road lanes (Demo Sample)",
            "Submerged ground-level electrical infrastructure risk (Demo Sample)",
            "Potential stranded residents requiring boat evacuation (Demo Sample)",
        ]
        actions = [
            "Dispatch amphibious/high-clearance rescue units to perimeter",
            "Verify road clearance before routing supply trucks through low-lying bridges",
            "Prioritize clean drinking water and dry medical kits",
        ]
        assessment = (
            f"[DEMO MODE] Simulated visual inspection of '{filename}' ({width}x{height}px) for {location}: "
            "Indicates severe surface water accumulation, probable road blockage, and urgent rescue/supply needs."
        )
    elif "earthquake" in dt:
        detected = "Structural Building Damage & Debris"
        severity = SeverityLevel.CRITICAL
        hazards = [
            "Compromised masonry & partial structural collapse (Demo Sample)",
            "Debris-blocked arterial road access (Demo Sample)",
            "Aftershock structural instability hazard (Demo Sample)",
        ]
        actions = [
            "Deploy urban search-and-rescue equipment and trauma first-aid kits",
            "Establish outdoor triage zone away from damaged facades",
            "Reroute heavy cargo away from fractured viaducts",
        ]
        assessment = (
            f"[DEMO MODE] Simulated structural inspection of '{filename}' ({width}x{height}px) for {location}: "
            "Indicates building damage, debris-obstructed access, and high trauma-care priority."
        )
    elif "cyclone" in dt:
        detected = "Storm Surge & Wind Infrastructure Damage"
        severity = SeverityLevel.HIGH
        hazards = [
            "Downed overhead power lines & uprooted trees (Demo Sample)",
            "Roofing damage and coastal surge flooding (Demo Sample)",
        ]
        actions = [
            "Secure shelter capacity with emergency blankets and food rations",
            "Clear primary hospital access corridors before dispatch",
        ]
        assessment = (
            f"[DEMO MODE] Simulated storm impact review of '{filename}' ({width}x{height}px) for {location}: "
            "Indicates wind-damaged infrastructure and coastal access disruption."
        )
    else:
        detected = f"{selected_disaster_type} Infrastructure Impact"
        severity = SeverityLevel.HIGH
        hazards = [
            "Corridor disruption impacting relief vehicle movement (Demo Sample)",
            "Localized infrastructure damage requiring field verification (Demo Sample)",
        ]
        actions = [
            "Assign alternate warehouse staging and verify route passability",
            "Prepare priority food, water, and medical relief packages",
        ]
        assessment = (
            f"[DEMO MODE] Simulated damage assessment of '{filename}' ({width}x{height}px) for {location}: "
            "Indicates supply corridor disruption and infrastructure vulnerability."
        )

    return ImageAnalysisResult(
        analysis_id=analysis_id,
        image_filename=filename,
        image_url=image_url,
        location=location,
        selected_disaster_type=selected_disaster_type,
        detected_disaster_type=detected,
        damage_assessment=assessment,
        severity_level=severity,
        identified_hazards=hazards,
        recommended_actions=actions,
        confidence_percent=None,  # Only report confidence when supported by live AI model
        analysis_mode="demo_simulated",
        disclaimer=(
            "DEMONSTRATION MODE: GEMINI_API_KEY is not configured. "
            "Results shown are simulated placeholders and NOT actual AI image detections."
        ),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


def analyze_disaster_image(
    image_path: Path,
    filename: str,
    image_url: str,
    location: str,
    selected_disaster_type: str,
) -> ImageAnalysisResult:
    """Analyze an uploaded disaster image using Gemini Vision if configured, else Demo Mode."""
    settings = get_settings()
    analysis_id = f"IMG-{uuid.uuid4().hex[:8].upper()}"

    with Image.open(image_path) as img:
        width, height = img.size

    if not settings.is_gemini_configured:
        return _build_demo_analysis(
            analysis_id=analysis_id,
            filename=filename,
            image_url=image_url,
            location=location,
            selected_disaster_type=selected_disaster_type,
            width=width,
            height=height,
        )

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.gemini_api_key)
        image_bytes = image_path.read_bytes()
        mime_type = "image/png" if image_path.suffix.lower() == ".png" else "image/jpeg"

        prompt = (
            "You are RescueNet AI's Disaster Image Intelligence Agent. "
            f"Analyze this disaster image reported at location '{location}' "
            f"(user-selected type: '{selected_disaster_type}'). "
            "Assess flooding, damaged buildings, blocked roads, infrastructure damage, "
            "possible rescue requirements, visible hazards, and severity. "
            "Return STRICT JSON with keys: "
            "detected_disaster_type (string), "
            "damage_assessment (concise paragraph), "
            "severity_level (one of: Critical, High, Medium, Low), "
            "identified_hazards (array of strings), "
            "recommended_actions (array of strings)."
        )

        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2,
            ),
        )
        parsed: Dict[str, Any] = json.loads(response.text)
        raw_sev = str(parsed.get("severity_level", "High")).capitalize()
        severity = (
            SeverityLevel(raw_sev)
            if raw_sev in {s.value for s in SeverityLevel}
            else SeverityLevel.HIGH
        )
        return ImageAnalysisResult(
            analysis_id=analysis_id,
            image_filename=filename,
            image_url=image_url,
            location=location,
            selected_disaster_type=selected_disaster_type,
            detected_disaster_type=parsed.get("detected_disaster_type", selected_disaster_type),
            damage_assessment=parsed.get("damage_assessment", "Gemini visual assessment completed."),
            severity_level=severity,
            identified_hazards=list(parsed.get("identified_hazards", [])),
            recommended_actions=list(parsed.get("recommended_actions", [])),
            confidence_percent=None,  # Gemini JSON response does not guarantee calibrated probability
            analysis_mode="gemini_live",
            disclaimer="Live Gemini Vision analysis. Field verification is still recommended before dispatch.",
            timestamp=datetime.now(timezone.utc).isoformat(),
        )
    except Exception as exc:
        fallback = _build_demo_analysis(
            analysis_id=analysis_id,
            filename=filename,
            image_url=image_url,
            location=location,
            selected_disaster_type=selected_disaster_type,
            width=width,
            height=height,
        )
        fallback.disclaimer = (
            f"Live Gemini call failed ({type(exc).__name__}); fell back to clearly labeled Demo Mode."
        )
        return fallback
