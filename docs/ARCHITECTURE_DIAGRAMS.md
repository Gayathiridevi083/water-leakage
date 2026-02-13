# System Architecture & Diagrams

## 1. High-Level Architecture Diagram
```mermaid
graph TD
    User[User / Dashboard] <-->|HTTP/WebSocket| API[FastAPI Backend]
    API <-->|Read/Write| DB[(SQLite Database)]
    API <-->|Inference| AI[AI Model (Random Forest)]
    
    subgraph "Simulation Engine"
        Sim[8-Node Simulator] -->|Generate Data| API
        Sim -->|Update State| RAM[In-Memory State]
    end
    
    subgraph "Frontend Layer"
        UI[React App]
        Three[3D Engine]
        Map[Leaflet Map]
        UI --> Three
        UI --> Map
    end
```

## 2. Sequence Diagram (Leak Event)
```mermaid
sequenceDiagram
    participant S as Sensor/Simulator
    participant B as Backend API
    participant M as AI Model
    participant D as Database
    participant F as Frontend Dashboard

    S->>B: Send Telemetry (Flow=300, Pres=12)
    B->>M: Predict(Flow, Pres)
    M-->>B: Result: LEAK (Prob 99.8%)
    B->>D: Log Event("CRITICAL LEAK", Node_7)
    B->>F: Broadcast WebSocket Msg (Status=CRITICAL)
    F->>F: Trigger Red Alert
    F->>F: Flash Map Marker
    F->>F: Pulse 3D Pipe
```

## 3. ER Diagram (Database)
```mermaid
erDiagram
    EVENT_LOG {
        int id PK
        datetime timestamp
        string node_id
        string type
        string severity
        string details
    }
    
    NODE_CONFIG {
        string node_id PK
        string name
        float latitude
        float longitude
    }

    NODE_CONFIG ||--o{ EVENT_LOG : generates
```

## 4. Class Diagram (Backend)
```mermaid
classDiagram
    class SensorNode {
        +String id
        +float flow_rate
        +float pressure
        +float turbidity
        +update_physics()
    }

    class SimulationEngine {
        +List[SensorNode] nodes
        +run_loop()
        +inject_anomaly()
    }

    class AIModel {
        +load()
        +predict(features)
        +predict_proba(features)
    }

    class ConnectionManager {
        +connect(websocket)
        +broadcast(msg)
    }

    SimulationEngine --> SensorNode
    SimulationEngine --> AIModel
    SimulationEngine --> ConnectionManager
```
