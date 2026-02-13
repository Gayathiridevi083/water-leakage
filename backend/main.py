from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import json
import random
import datetime

# --- CONFIG ---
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

app = FastAPI(title="Smart Water Pipeline API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- UTILS ---
def create_nodes():
    nodes = []
    num = len(NODE_NAMES)
    lat_step = (END_COORD[0] - START_COORD[0]) / (num - 1)
    lon_step = (END_COORD[1] - START_COORD[1]) / (num - 1)
    for i, name in enumerate(NODE_NAMES):
        nodes.append({
            "id": f"NODE_{i+1:03d}",
            "name": name,
            "lat": START_COORD[0] + (lat_step * i),
            "lon": START_COORD[1] + (lon_step * i)
        })
    return nodes

NODES_CONFIG = create_nodes()
node_states = {n['id']: {**n, "flow_rate": 1000.0, "pressure": 45.0, "status": "NORMAL"} for n in NODES_CONFIG}

def calculate_wsi(ph, turbidity, temperature):
    ph_score = max(0, 100 - (abs(ph - 7.0) * 40))
    turb_score = max(0, 100 - (turbidity * 20))
    temp_score = max(0, 100 - (abs(temperature - 25) * 5))
    return round((ph_score * 0.3) + (turb_score * 0.5) + (temp_score * 0.2), 1)

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        # Send immediate data on connect
        await websocket.send_text(json.dumps(list(node_states.values())))

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                pass # Handle dead connections silently

manager = ConnectionManager()

async def simulate_network():
    print("Starting Simulation Loop...")
    while True:
        for nid, prev in node_states.items():
            # Physics
            flow = max(0, prev.get('flow_rate', 1000) + random.uniform(-20, 20))
            pressure = max(0, prev.get('pressure', 45) + random.uniform(-1, 1))
            
            # WSI Inputs
            turb = max(0, random.uniform(0.1, 4.0))
            ph = max(0, random.uniform(6.8, 7.8))
            temp = max(15, min(35, prev.get('temperature', 25) + random.uniform(-0.5, 0.5)))
            
            # Simulated Anomalies
            if random.random() < 0.02: # 2% chance of anomaly per tick
                if random.random() < 0.5:
                    flow *= 0.6 # Leak
                else:
                    turb = random.uniform(20, 50) # Contamination

            # Calculate Status
            wsi = calculate_wsi(ph, turb, temp)
            leak_prob = round(random.uniform(0, 10), 1)
            
            status = "NORMAL"
            if flow < 700 or pressure < 30:
                status = "CRITICAL"
                leak_prob = round(random.uniform(80, 95), 1)
            elif wsi < 50:
                status = "WARNING"

            # Update State
            node_states[nid].update({
                "timestamp": datetime.datetime.now().isoformat(),
                "flow_rate": round(flow, 2),
                "pressure": round(pressure, 2),
                "turbidity": round(turb, 2),
                "ph": round(ph, 2),
                "temperature": round(temp, 2),
                "leak_probability": leak_prob,
                "wsi": wsi,
                "status": status
            })

        # Broadcast
        if manager.active_connections:
            await manager.broadcast(json.dumps(list(node_states.values())))
        
        await asyncio.sleep(2) # 2s update rate

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulate_network())

@app.get("/")
def read_root():
    return {"status": "running"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
