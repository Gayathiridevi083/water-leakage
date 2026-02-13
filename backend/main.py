from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import asyncio
import json
import random
import datetime
import joblib
import numpy as np
import pandas as pd
import math

app = FastAPI(title="Smart Water Pipeline Monitoring API (Pro)")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Database Setup ---
SQLALCHEMY_DATABASE_URL = "sqlite:///./water_db.sqlite"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class EventLog(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    node_id = Column(String)
    type = Column(String)
    details = Column(String)
    severity = Column(String)

Base.metadata.create_all(bind=engine)

# --- AI Model ---
try:
    leak_model = joblib.load("leak_model.pkl")
    print("Leak Model loaded.")
except:
    print("Leak Model not found. Using random fallback.")
    leak_model = None

# --- Node Configuration (Specific Names) ---
# Interpolating coordinates between Guindy (13.0105, 80.2209) and Vadapalani (13.0524, 80.2120)
# But assigning specific landmark names to them.

NODE_NAMES = [
    "Guindy Intake",
    "Saidapet Pump",
    "Nandanam Junction",
    "T-Nagar Reservoir",
    "Panagal Park",
    "Kodambakkam High",
    "Liberty Bridge",
    "Vadapalani Terminus"
]

START_COORD = (13.0105, 80.2209)
END_COORD = (13.0524, 80.2120)

def create_nodes():
    nodes = []
    num = len(NODE_NAMES)
    lat_step = (END_COORD[0] - START_COORD[0]) / (num - 1)
    lon_step = (END_COORD[1] - START_COORD[1]) / (num - 1)
    
    for i, name in enumerate(NODE_NAMES):
        lat = START_COORD[0] + (lat_step * i)
        lon = START_COORD[1] + (lon_step * i)
        nodes.append({
            "id": f"NODE_{i+1:03d}",
            "name": name,
            "lat": lat,
            "lon": lon
        })
    return nodes

NODES_CONFIG = create_nodes()

# Global State
node_states = {node['id']: {**node, "flow_rate": 1000, "pressure": 45, "status": "NORMAL"} for node in NODES_CONFIG}

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

def calculate_wsi(ph, turbidity, temperature):
    ph_score = max(0, 100 - (abs(ph - 7.0) * 40))
    turb_score = max(0, 100 - (turbidity * 20))
    temp_score = max(0, 100 - (abs(temperature - 25) * 5))
    return round((ph_score * 0.3) + (turb_score * 0.5) + (temp_score * 0.2), 1)

async def simulate_network():
    """Simulates 8 nodes concurrently."""
    while True:
        updates = []
        for node in NODES_CONFIG:
            nid = node['id']
            prev = node_states[nid]
            
            # Physics
            flow_rate = max(0, prev['flow_rate'] + random.uniform(-20, 20))
            pressure = max(0, prev['pressure'] + random.uniform(-1, 1))
            turbidity = max(0, random.uniform(0.1, 4.0)) 
            ph = max(0, random.uniform(6.8, 7.8))
            temperature = max(15, min(35, prev.get('temperature', 25) + random.uniform(-0.5, 0.5)))
            
            # Anomalies
            if random.random() < 0.01 and prev['status'] == 'NORMAL': # Leak
                flow_rate *= 0.6
                pressure *= 0.5
            
            if random.random() < 0.01 and prev['status'] == 'NORMAL': # Contamination
                turbidity = random.uniform(20, 50)
                ph = random.uniform(4, 5)

            # AI Prediction
            leak_prob = 0
            if leak_model:
                try:
                    probs = leak_model.predict_proba([[flow_rate, pressure]])[0]
                    leak_prob = round(probs[1] * 100, 1)
                except:
                    pass
            
            status = "NORMAL"
            wsi = calculate_wsi(ph, turbidity, temperature)
            
            if leak_prob > 70:
                status = "CRITICAL"
            elif wsi < 50:
                status = "WARNING"
            
            if status == "NORMAL":
                flow_rate = flow_rate * 0.9 + 1000 * 0.1
                pressure = pressure * 0.9 + 45 * 0.1

            current_state = {
                "id": nid,
                "name": node['name'],
                "lat": node['lat'],
                "lon": node['lon'],
                "timestamp": datetime.datetime.now().isoformat(),
                "flow_rate": round(flow_rate, 2),
                "pressure": round(pressure, 2),
                "turbidity": round(turbidity, 2),
                "ph": round(ph, 2),
                "temperature": round(temperature, 2),
                "leak_probability": leak_prob,
                "wsi": wsi,
                "status": status
            }
            node_states[nid] = current_state
            updates.append(current_state)

        await manager.broadcast(json.dumps(updates))
        await asyncio.sleep(3)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulate_network())

@app.get("/")
def read_root():
    return {"message": "Smart Water Infrastructure API (Pro) Running"}

@app.get("/live-data")
def get_live_data():
    return list(node_states.values())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
