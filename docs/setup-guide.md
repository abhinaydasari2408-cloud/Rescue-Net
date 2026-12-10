# RescueNet AI — Detailed Setup & Deployment Guide

## Step 1: Configure Optional API Keys
Copy `backend/.env.example` to `backend/.env`:
- `GEMINI_API_KEY`: Enables live Gemini Vision image analysis. Leave blank for clearly labeled Demo Mode.
- `WEATHER_API_KEY`: Enables live OpenWeatherMap weather risk checks.
- `FIREBASE_PROJECT_ID` & `FIREBASE_CREDENTIALS_PATH`: Enables Firestore persistence (uncomment `firebase-admin` in `backend/requirements.txt`).
- `GOOGLE_MAPS_API_KEY`: Optional server-side Google Maps routing integration.

## Step 2: Run Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

## Step 3: Production Build (Frontend)
```powershell
cd frontend
npm run build
```
This outputs optimized static assets to `frontend/dist/`, ready to deploy on Vercel, Netlify, Firebase Hosting, or behind FastAPI/Nginx.
