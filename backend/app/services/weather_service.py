"""Weather Monitoring service supporting OpenWeatherMap API or clearly labeled scenario simulation."""

from typing import Any, Dict
import httpx

from app.core.config import get_settings
from app.services.seed_data import GRAPH_NODES, SCENARIO_META


def get_weather_assessment(scenario: str, location: str) -> Dict[str, Any]:
    """Fetch live weather if WEATHER_API_KEY is configured, otherwise return simulated scenario weather."""
    settings = get_settings()
    meta = SCENARIO_META.get(scenario, SCENARIO_META["severe_flooding"])

    if settings.is_weather_configured:
        node = GRAPH_NODES.get(location) or GRAPH_NODES["Central Depot"]
        try:
            resp = httpx.get(
                "https://api.openweathermap.org/data/2.5/weather",
                params={
                    "lat": node["lat"],
                    "lon": node["lng"],
                    "appid": settings.weather_api_key,
                    "units": "metric",
                },
                timeout=5.0,
            )
            resp.raise_for_status()
            data = resp.json()
            wind_kmh = round(float(data.get("wind", {}).get("speed", 0)) * 3.6, 1)
            desc = data.get("weather", [{}])[0].get("description", "clear")
            temp_c = data.get("main", {}).get("temp", 25)
            risk = "Critical" if wind_kmh > 75 else "High" if wind_kmh > 45 or "storm" in desc else "Medium"
            return {
                "mode": "live_weather_api",
                "location": location,
                "summary": f"{desc.title()}, {temp_c}°C, wind {wind_kmh} km/h",
                "delivery_risk": risk,
                "advisory": "Live OpenWeatherMap telemetry retrieved.",
            }
        except Exception:
            pass

    return {
        "mode": "demo_simulated",
        "location": location,
        "summary": meta["weather_summary"],
        "delivery_risk": meta["weather_risk"],
        "advisory": "Simulated scenario weather profile (no live weather API configured).",
    }
