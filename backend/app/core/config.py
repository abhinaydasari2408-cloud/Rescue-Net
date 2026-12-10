"""Application configuration and environment status helpers."""

import os
import tempfile
from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


def _default_storage_root() -> Path:
    """Use writable /tmp storage on Vercel serverless functions, local repo dir otherwise."""
    if os.environ.get("VERCEL"):
        return Path(tempfile.gettempdir()) / "rescuenet-ai"
    return BASE_DIR


def _default_data_dir() -> Path:
    return _default_storage_root() / "data"


def _default_uploads_dir() -> Path:
    return _default_storage_root() / "uploads"


class Settings(BaseSettings):
    """Central configuration loaded from environment variables or backend/.env."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "RescueNet AI"
    app_env: str = "development"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    enable_google_adk: bool = False

    weather_api_key: str = ""
    google_maps_api_key: str = ""

    firebase_project_id: str = ""
    firebase_credentials_path: str = ""
    firebase_storage_bucket: str = ""

    max_image_size_mb: int = 10
    demo_commander_token: str = "rescuenet-demo-commander"

    data_dir: Path = Field(default_factory=_default_data_dir)
    uploads_dir: Path = Field(default_factory=_default_uploads_dir)

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        for env_key in ("VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
            host = os.environ.get(env_key, "").strip()
            if host:
                origin = host if host.startswith(("http://", "https://")) else f"https://{host}"
                if origin not in origins:
                    origins.append(origin)
        return origins

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key and self.gemini_api_key.strip())

    @property
    def is_firebase_configured(self) -> bool:
        return bool(
            self.firebase_project_id.strip()
            and self.firebase_credentials_path.strip()
            and Path(self.firebase_credentials_path.strip()).exists()
        )

    @property
    def is_weather_configured(self) -> bool:
        return bool(self.weather_api_key and self.weather_api_key.strip())

    @property
    def is_maps_configured(self) -> bool:
        return bool(self.google_maps_api_key and self.google_maps_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    return settings
