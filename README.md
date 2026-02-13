# Smart Water Infrastructure & Public Health Intelligence Platform (Pro)

## Overview
A "Hackathon Winning" grade IoT project simulating a city-scale water pipeline network (Chennai: Guindy to Vadapalani). It features 8-node geospatial simulation, AI-driven leak detection, contamination monitoring (Water Safety Index), and a futuristic dashboard with 3D digital twins.

## Key Features (Pro Version)
- **Geospatial Network**: 8 simulated nodes mapped with real coordinates on an interactive dark-mode map (Leaflet).
- **3D Digital Twin**: Interactive 3D pipeline visualization using Three.js that pulses red during leaks.
- **Smart Analytics**: 
  - **AI Leak Detection**: Random Forest model analyzing Flow/Pressure.
  - **Water Safety Index (WSI)**: Real-time quality scoring based on pH, turbidity, and temp.
- **Real-time Simulation**: Physics-based simulated data streaming via WebSockets.

## Tech Stack
- **Frontend**: React, Vite, Tailwind CSS, Three.js, React-Leaflet, Framer Motion.
- **Backend**: FastAPI, SQLite, Scikit-Learn, WebSockets.
- **Data**: Synthetic generator with anomaly injection (Leaks, Contamination).

## Installation

### 1. Backend
```bash
cd backend
pip install -r requirements.txt
# Generate Pro Dataset & Train Model
python generate_data.py
python train_model.py
# Start API
uvicorn main:app --reload
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

## Dashboard Navigation
- **OVERVIEW**: System health gauge, active red/purple alerts, active node list.
- **ANALYTICS**: Real-time charts for averaged flow/pressure.
- **MAP**: Interactive map showing all 8 nodes. Markers change color (Green/Yellow/Red/Purple) based on status.
- **3D**: 3D view of the pipeline section. Rotatable and Zoomable.

## Simulation Scenarios
The system automatically triggers:
1. **Critical Leaks** (Red): Massive drop in flow/pressure. 
   - *Visual*: Map marker turns Red, 3D Pipe pulses Red.
2. **Contamination** await (Purple): High turbidity or acidic pH.
   - *Visual*: Map marker turns Purple, WSI score drops.
