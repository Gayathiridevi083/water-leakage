# API Sample Responses (Pro Version)

## 1. GET /live-data (Multi-Node)
**Request:** `GET http://localhost:8000/live-data`
**Response:**
```json
[
  {
    "id": "NODE_001",
    "name": "Guindy Intake",
    "lat": 13.0105,
    "lon": 80.2209,
    "timestamp": "2026-02-13T23:10:05.123Z",
    "flow_rate": 1002.5,
    "pressure": 45.2,
    "turbidity": 2.1,
    "ph": 7.5,
    "temperature": 26.5,
    "leak_probability": 1.2,
    "wsi": 98.2,
    "status": "NORMAL"
  },
  {
    "id": "NODE_007",
    "name": "Liberty Bridge",
    "lat": 13.0490,
    "lon": 80.2180,
    "timestamp": "2026-02-13T23:10:05.123Z",
    "flow_rate": 350.5,
    "pressure": 12.4,
    "turbidity": 2.2,
    "ph": 7.4,
    "temperature": 26.4,
    "leak_probability": 99.8,
    "wsi": 97.9,
    "status": "CRITICAL"
  }
  // ... (6 other nodes)
]
```

## 2. WebSocket Stream (Real-time Broadcast)
**Event:**
```json
[
  {
    "id": "NODE_004",
    "name": "T-Nagar Reservoir",
    "lat": 13.0350,
    "lon": 80.2350,
    "timestamp": "2026-02-13T23:10:35.555Z",
    "flow_rate": 998.0,
    "pressure": 45.0,
    "turbidity": 45.2,
    "ph": 4.8,
    "temperature": 27.1,
    "leak_probability": 3.5,
    "wsi": 32.5,
    "status": "WARNING"
  }
]
```

## 3. GET / (Root)
**Response:**
```json
{
  "message": "Smart Water Infrastructure API (Pro) Running"
}
```

## 4. cURL for Data Fetching
```bash
curl -X GET "http://localhost:8000/live-data" -H "accept: application/json"
```

## 5. Event Log Database Schema (SQLite)
Table `events`:
- `id`: Integer (PK)
- `timestamp`: DateTime
- `node_id`: String
- `type`: String ("LEAK", "CONTAMINATION")
- `severity`: String ("CRITICAL", "WARNING")
- `details`: String

## 6. WSI Calculation Formula
```python
ph_score = max(0, 100 - (abs(ph - 7.0) * 40))
turb_score = max(0, 100 - (turbidity * 20))
temp_score = max(0, 100 - (abs(temp - 25) * 5))
WSI = (ph_score * 0.3) + (turb_score * 0.5) + (temp_score * 0.2)
```

## 7. AI Model Input/Output
**Input Vector:** `[Flow_Rate, Pressure]`
**Output:** 
- `0`: No Leak
- `1`: Leak Detected
**Probability:** `model.predict_proba(X)[1]` -> % likelihood of leak.
