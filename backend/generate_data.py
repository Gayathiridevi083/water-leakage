import pandas as pd
import numpy as np
import datetime
import random

# Configuration
NODES = [
    {"id": "NODE_001", "name": "Guindy Intake", "lat": 13.0105, "lon": 80.2209},
    {"id": "NODE_002", "name": "Saidapet Pump", "lat": 13.0170, "lon": 80.2200},
    {"id": "NODE_003", "name": "Nandanam Junction", "lat": 13.0250, "lon": 80.2300},
    {"id": "NODE_004", "name": "T-Nagar Reservoir", "lat": 13.0350, "lon": 80.2350},
    {"id": "NODE_005", "name": "Panagal Park", "lat": 13.0400, "lon": 80.2320},
    {"id": "NODE_006", "name": "Kodambakkam High", "lat": 13.0450, "lon": 80.2250},
    {"id": "NODE_007", "name": "Liberty Bridge", "lat": 13.0490, "lon": 80.2180},
    {"id": "NODE_008", "name": "Vadapalani Terminus", "lat": 13.0524, "lon": 80.2120}
]

def calculate_wsi(ph, turbidity, temperature):
    """
    Calculate Water Safety Index (WSI).
    Weights: Turbidity 0.5, pH 0.3, Temp 0.2
    """
    # Normalize values to 0-100 score (Simplified logic for demo)
    
    # pH Score: Optimal 7.0 -> 100. Deviation reduces score.
    ph_diff = abs(ph - 7.0)
    ph_score = max(0, 100 - (ph_diff * 40)) 
    
    # Turbidity Score: 0 -> 100. >5 -> 0.
    turb_score = max(0, 100 - (turbidity * 20))
    
    # Temp Score: 25 -> 100. 
    temp_diff = abs(temperature - 25)
    temp_score = max(0, 100 - (temp_diff * 5))
    
    wsi = (ph_score * 0.3) + (turb_score * 0.5) + (temp_score * 0.2)
    return round(wsi, 1)

def generate_data(num_samples=10000):
    start_time = datetime.datetime.now() - datetime.timedelta(days=7)
    data = []

    for i in range(num_samples):
        timestamp = start_time + datetime.timedelta(minutes=i)
        
        # Pick a random node
        node = random.choice(NODES)
        
        # Base realistic values
        flow_rate = random.uniform(950, 1050)
        pressure = random.uniform(42, 48)
        turbidity = random.uniform(0.1, 4.0)
        ph = random.uniform(6.8, 7.8)
        temperature = random.uniform(22, 28)
        
        is_leak = 0
        is_contamination = 0
        status = "NORMAL"

        # Inject Anomalies
        rand_val = random.random()
        
        # 2% Leak Probability
        if rand_val < 0.02:
            is_leak = 1
            flow_rate = flow_rate * random.uniform(0.4, 0.7) # Drop > 25%
            pressure = pressure * random.uniform(0.4, 0.7)   # Drop > 20%
            status = "CRITICAL" # Leak
        
        # 2% Contamination Probability
        elif rand_val < 0.04:
            is_contamination = 1
            turbidity = random.uniform(15, 60) # High turbidity
            ph = random.choice([random.uniform(3, 5), random.uniform(9, 11)]) # acidic or basic
            status = "WARNING" # Contamination

        wsi = calculate_wsi(ph, turbidity, temperature)
        
        if wsi < 50:
            status = "WARNING"
            if is_leak: status = "CRITICAL"

        data.append([
            timestamp, node['id'], node['lat'], node['lon'], 
            round(flow_rate, 2), round(pressure, 2), round(turbidity, 2), 
            round(ph, 2), round(temperature, 2), 
            round(wsi, 1), is_leak, is_contamination, status
        ])

    df = pd.DataFrame(data, columns=[
        'timestamp', 'node_id', 'latitude', 'longitude', 
        'flow_rate', 'pressure', 'turbidity', 'ph', 'temperature', 
        'wsi', 'is_leak', 'is_contamination', 'status'
    ])
    return df

if __name__ == "__main__":
    print("Generating Pro dataset...")
    df = generate_data()
    df.to_csv("water_pipeline_data_pro.csv", index=False)
    print("Dataset 'water_pipeline_data_pro.csv' generated.")
