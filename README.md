# RescueNet AI — Autonomous Emergency Response & Intelligent Supply Chain Coordination

**RescueNet AI** is a full-stack emergency response and disaster supply chain command center built with **React + TypeScript + Tailwind CSS** on the frontend and **Python + FastAPI + Modular Multi-Agent AI** on the backend.

> **Important Safety & Demo Notice**: Unless external API keys (`GEMINI_API_KEY`, `WEATHER_API_KEY`, `GOOGLE_MAPS_API_KEY`, Firebase credentials) are configured in `backend/.env`, RescueNet AI runs in **clearly labeled Demonstration / Local Development Mode**. Simulated vehicle positions, routes, weather profiles, and fallback image analyses are never presented as live detections, and human-in-the-loop approval is required before staging relief allocations or dispatches.

---

## Key Features

1. **Emergency Command Overview** — Live scenario switcher (*Severe Flooding*, *Earthquake*, *Cyclone*, *Supply Chain Disruption*), 8 real-time KPIs, interactive Recharts analytics, and one-click **Load Demo Scenario**.
2. **Interactive Disaster Monitoring Map** — Leaflet map with layer controls for Affected Areas, Active Emergencies, Hospitals, Shelters, Warehouses, Supply Centers, Blocked Roads, Delivery Routes, and Simulated Vehicles.
3. **Disaster Image Intelligence** — Secure JPG/JPEG/PNG upload with Gemini Vision API integration (and clearly labeled Demo Mode fallback) + one-click saving of analyzed incidents.
4. **7 Specialized AI Agents + Central AI Coordinator** — Modular Python agents (with a Google ADK integration adapter) executing a 10-step Automated Emergency Response Workflow with conflict resolution and human approval.
5. **Supply & Inventory Management** — CRUD inventory, warehouse/supplier tracking, low-stock alerts, and consistent stock deduction on approved allocations.
6. **Emergency Requests** — Priority scoring based on severity, affected population, and stock availability; approve/reject/allocate controls.
7. **Safe Route Optimization** — Dijkstra graph-based pathfinder avoiding blocked roads and hazard zones, returning primary & alternative routes with verification advisories.
8. **Delivery Tracking** — Status lifecycle (`Pending` → `Approved` → `Dispatched` → `In Transit` → `Delivered` / `Delayed` / `Cancelled`) with history logs.
9. **Alerts & Notifications** — Event-driven alerts with category/severity filters, read/unread badges, and resolution controls.
10. **Reports & Analytics** — Operational metrics, date range filtering, charts, and CSV export.

---

## Quick Start for Beginners

### Prerequisites
- **Python 3.11+** (tested on Python 3.13)
- **Node.js 20+ LTS** and **npm**

### 1. Start the Backend (Terminal 1)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Backend API docs will be available at: `http://127.0.0.1:8000/docs`

### 2. Start the Frontend (Terminal 2)

```powershell
cd frontend
npm install
npm run dev
```

Open your browser to: `http://localhost:5173`

### 3. Run the Hackathon Demo Workflow
1. Click **Load Demo Scenario** in the left sidebar or Overview header (*Severe Flooding*).
2. Go to **Image Intelligence**, upload any disaster `.jpg` or `.png` photo, enter `Rivergate North`, and click **Submit for AI Analysis**, then **Save Analyzed Incident to System**.
3. Go to **AI Agent Center** and click **Run AI Emergency Response** to watch all 7 agents + Central Coordinator produce a response plan.
4. Click **Approve & Stage Delivery** to authorize inventory allocation and create a simulated relief delivery.
5. Inspect **Supply Management**, **Delivery Tracking**, **Disaster Map**, and **Reports & Analytics** to see all numbers update consistently.
