# PORTMIND AI
**Intelligent Digital Twin & Self-Recovering Port Management System**

> *Predict Disruptions. Optimize Resources. Recover Operations.*

## Architecture & Tech Stack
- **Frontend:** React + Vite + Tailwind CSS + Lucide React + Recharts + Interactive 2D SVG Digital Twin
- **Backend:** Python + FastAPI + SQLite (`backend/portmind.db`, auto-created on first run)
- **Intelligence Engines (`backend/engine.py`):**
  - Dynamic Port Stress Score (0–100) & Port Health Score
  - Weighted Smart Resource Allocation Engine (Availability 30%, Health 25%, Distance 20%, Fuel/Readiness 15%, Workload 10%) with Explainable AI reasons
  - Ripple Effect Intelligence Engine (traces Crane → Ship → Containers → Vehicles → Warehouse → Dispatch cascades and executes self-recovery plans)
  - What-If Scenario Sandbox Simulator & Rule/Trend Predictive Intelligence

## Team Setup (After Cloning from GitHub)

### 1. Install Backend Dependencies
```powershell
cd backend
pip install -r requirements.txt
```

### 2. Install Frontend Dependencies & Build
```powershell
cd ../frontend
npm install
npm run build
```

### 3. Run the App (Single Server)
```powershell
cd ../backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```
Open **http://127.0.0.1:8000** in your browser.

### Optional Development Mode (Hot Reload)
- Terminal 1 (Backend): `cd backend; python -m uvicorn main:app --reload --port 8000`
- Terminal 2 (Frontend): `cd frontend; npm run dev` (opens on http://localhost:5173 with `/api` proxied to `:8000`)

## 7-Scene Judge Demo Tour
Click **7-Scene Judge Demo Tour** in the top bar of the UI to step directly through all 7 demonstration scenes.
