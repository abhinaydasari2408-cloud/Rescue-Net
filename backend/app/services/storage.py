"""Persistent storage repository supporting local JSON storage and optional Firebase Firestore."""

import json
import threading
from pathlib import Path
from typing import Any, Dict, Optional

from app.core.config import get_settings
from app.services.seed_data import build_scenario_dataset


class StorageRepository:
    """
    Thread-safe repository persisting RescueNet AI state.
    - Default: Local JSON file (`backend/data/rescuenet_db.json`) for zero-config development.
    - Optional: Firebase Firestore (`firebase-admin`) when credentials are configured.
    """

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._settings = get_settings()
        self._db_file: Path = self._settings.data_dir / "rescuenet_db.json"
        self._firestore_client: Optional[Any] = None
        self._storage_mode = "local_json"
        self._init_firebase_if_configured()
        self._ensure_initialized()

    @property
    def storage_mode(self) -> str:
        return self._storage_mode

    def _init_firebase_if_configured(self) -> None:
        if not self._settings.is_firebase_configured:
            return
        try:
            import firebase_admin
            from firebase_admin import credentials, firestore

            if not firebase_admin._apps:
                cred = credentials.Certificate(self._settings.firebase_credentials_path)
                firebase_admin.initialize_app(
                    cred,
                    {
                        "projectId": self._settings.firebase_project_id,
                        **(
                            {"storageBucket": self._settings.firebase_storage_bucket}
                            if self._settings.firebase_storage_bucket
                            else {}
                        ),
                    },
                )
            self._firestore_client = firestore.client()
            self._storage_mode = "firebase_firestore"
        except Exception:
            # Graceful fallback to local JSON if firebase-admin is unavailable or invalid
            self._firestore_client = None
            self._storage_mode = "local_json"

    def _ensure_initialized(self) -> None:
        with self._lock:
            if not self._db_file.exists():
                initial = build_scenario_dataset("severe_flooding")
                self._write_state(initial)

    def read_state(self) -> Dict[str, Any]:
        with self._lock:
            if self._firestore_client is not None:
                try:
                    doc = self._firestore_client.collection("rescuenet_state").document("current").get()
                    if doc.exists:
                        return doc.to_dict()
                except Exception:
                    pass
            if not self._db_file.exists():
                initial = build_scenario_dataset("severe_flooding")
                self._write_state(initial)
                return initial
            with self._db_file.open("r", encoding="utf-8") as f:
                return json.load(f)

    def _write_state(self, state: Dict[str, Any]) -> None:
        with self._db_file.open("w", encoding="utf-8") as f:
            json.dump(state, f, indent=2)
        if self._firestore_client is not None:
            try:
                self._firestore_client.collection("rescuenet_state").document("current").set(state)
            except Exception:
                pass

    def write_state(self, state: Dict[str, Any]) -> None:
        with self._lock:
            self._write_state(state)

    def reset_to_scenario(self, scenario: str) -> Dict[str, Any]:
        with self._lock:
            state = build_scenario_dataset(scenario)
            self._write_state(state)
            return state


_storage_instance: Optional[StorageRepository] = None


def get_storage() -> StorageRepository:
    global _storage_instance
    if _storage_instance is None:
        _storage_instance = StorageRepository()
    return _storage_instance
