"""Security utilities: file upload validation and commander auth integration point."""

from pathlib import Path
from typing import Optional
from fastapi import Header, HTTPException, UploadFile, status

from app.core.config import get_settings

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_IMAGE_MIME_TYPES = {"image/jpeg", "image/png", "image/jpg"}


async def validate_image_upload(file: UploadFile) -> bytes:
    """Validate uploaded image extension, MIME type, magic bytes, and size."""
    settings = get_settings()
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must have a valid filename.",
        )

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file extension '{ext}'. Allowed: JPG, JPEG, PNG.",
        )

    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported MIME type '{file.content_type}'. Allowed: JPEG or PNG.",
        )

    content = await file.read()
    max_bytes = settings.max_image_size_mb * 1024 * 1024
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum allowed size of {settings.max_image_size_mb} MB.",
        )

    # Verify PNG or JPEG magic header so renamed non-images are rejected
    is_jpeg = content.startswith(b"\xff\xd8\xff")
    is_png = content.startswith(b"\x89PNG\r\n\x1a\n")
    if not (is_jpeg or is_png):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image file signature. File must be a valid JPEG or PNG image.",
        )

    return content


def get_current_commander(authorization: Optional[str] = Header(default=None)) -> dict:
    """
    Basic authentication integration point.
    In local demo mode, returns the active Commander profile when unauthenticated
    or validates Bearer token if provided, making Firebase Auth / JWT easy to plug in.
    """
    settings = get_settings()
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
        if token != settings.demo_commander_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid commander session token.",
            )
    return {
        "user_id": "cmdr-01",
        "name": "Commander Aria Vance",
        "role": "Emergency Operations Lead",
        "clearance": "human-approval-required",
        "auth_mode": "demo_session",
    }
