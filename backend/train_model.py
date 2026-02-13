import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
import joblib
import numpy as np

def train_model():
    print("Loading data...")
    try:
        df = pd.read_csv("water_pipeline_data_pro.csv")
    except FileNotFoundError:
        print("Error: CSV not found. Run generate_data.py first.")
        return

    # Features: Flow, Pressure (Main indicators for leak)
    # We define a 'Leak' model specifically
    X = df[['flow_rate', 'pressure']]
    y = df['is_leak']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    print("Training Random Forest Classifier for Leak Detection...")
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    acc = accuracy_score(y_test, preds)
    print(f"Model Accuracy: {acc * 100:.2f}%")

    print("Saving model...")
    joblib.dump(model, "leak_model.pkl")
    print("Model saved to 'leak_model.pkl'.")

if __name__ == "__main__":
    train_model()
