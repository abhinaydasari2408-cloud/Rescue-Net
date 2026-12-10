# RescueNet AI — Beginner Quick-Start Script (Windows PowerShell)
$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$NodePath = "$env:LOCALAPPDATA\Programs\nodejs"
if (Test-Path $NodePath) {
    $env:PATH = "$NodePath;$env:PATH"
}

Write-Host "Starting RescueNet AI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

Write-Host "Starting RescueNet AI Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\frontend'; `$env:PATH='$NodePath;' + `$env:PATH; npm run dev"

Write-Host "Both servers launched! Open http://localhost:5173 in your browser." -ForegroundColor Green
