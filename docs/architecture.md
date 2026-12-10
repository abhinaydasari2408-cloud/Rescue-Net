# RescueNet AI — System Architecture

## 1. High-Level Architecture

```
React + Vite + TypeScript (Port 5173)
   │  /api/* & /uploads/* proxied in dev via vite.config.ts
   ▼
FastAPI REST API (Port 8000)
   ├── Core Security & Config (backend/app/core/)
   │     ├── File type/MIME/magic-byte & size validation (JPG/JPEG/PNG <= 10 MB)
   │     └── Environment-based secrets (never sent to frontend)
   ├── Services (backend/app/services/)
   │     ├── StorageRepository (Local JSON default <-> Firebase Firestore optional)
   │     ├── GeminiService (Gemini Vision API <-> Demo Mode fallback)
   │     ├── WeatherService (OpenWeatherMap <-> Scenario simulated weather)
   │     └── RouteSolver (Dijkstra safe-corridor graph algorithm)
   └── Multi-Agent AI & Workflow (backend/app/agents/ & workflows/)
         ├── CentralAICoordinator (orchestration + conflict resolution + approval gate)
         ├── DisasterDetectionAgent
         ├── ImageAnalysisAgent
         ├── WeatherMonitoringAgent
         ├── RiskAssessmentAgent
         ├── ResourceManagementAgent
         ├── RouteOptimizationAgent
         └── LogisticsCoordinationAgent
```

## 2. Database & Persistence Design

`StorageRepository` (`backend/app/services/storage.py`) maintains a structured schema across 14 collections/entities:
`users`, `emergency_incidents`, `emergency_requests`, `disaster_images`, `ai_analysis_results`, `ai_agent_activities`, `warehouses`, `suppliers`, `inventory`, `vehicles`, `delivery_assignments`, `routes`, `alerts`, and `activity_logs`.

- **Local Development Mode (Default)**: Persists state in `backend/data/rescuenet_db.json` with thread-safe locking (`RLock`).
- **Firebase Firestore Mode (Optional)**: When `FIREBASE_PROJECT_ID` and `FIREBASE_CREDENTIALS_PATH` are set in `backend/.env` and `firebase-admin` is installed, state syncs directly to Firestore (`rescuenet_state/current`).

## 3. Google ADK Integration Point

`backend/app/agents/adk_adapter.py` defines `GoogleADKBridge`, inspecting whether `google-adk` is installed and `ENABLE_GOOGLE_ADK=true` + `GEMINI_API_KEY` are configured, exposing the exact 8-agent topology (`Sequential/Coordinator` + 7 `SubAgent` specs).
