"""Alert generation helper linked to application events."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict


def create_alert_record(
    state: Dict[str, Any],
    category: str,
    severity: str,
    location: str,
    description: str,
) -> Dict[str, Any]:
    """Append a structured alert to persistent state."""
    alert = {
        "alert_id": f"ALT-{uuid.uuid4().hex[:6].upper()}",
        "category": category,
        "severity": severity,
        "location": location,
        "description": description,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "read": False,
        "resolved": False,
    }
    state.setdefault("alerts", []).insert(0, alert)
    return alert
