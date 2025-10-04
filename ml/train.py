import os
import pandas as pd
import numpy as np
from xgboost import XGBClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score
from joblib import dump


def generate_synthetic(n: int = 5000, seed: int = 42):
    rng = np.random.default_rng(seed)
    impressions = rng.integers(1, 1000, size=n)
    clicks = (impressions * rng.uniform(0.01, 0.2, size=n)).astype(int)
    conversions = (clicks * rng.uniform(0.01, 0.3, size=n)).astype(int)
    # Inject fraud: extreme CTR or conversions
    mask = rng.random(size=n) < 0.15
    clicks[mask] = np.maximum(clicks[mask], (impressions[mask] * 0.7).astype(int))
    conversions[mask] = np.maximum(conversions[mask], (clicks[mask] * 0.8).astype(int))
    y = mask.astype(int)
    X = np.column_stack([impressions, clicks, conversions])
    return X, y


def main():
    X, y = generate_synthetic()
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    model = XGBClassifier(n_estimators=150, max_depth=4, learning_rate=0.1, subsample=0.9, colsample_bytree=0.9, tree_method="hist")
    model.fit(X_train, y_train)
    proba = model.predict_proba(X_test)[:, 1]
    auc = roc_auc_score(y_test, proba)
    print({"auc": float(auc)})
    os.makedirs("backend/fraud_detection_service/models", exist_ok=True)
    path = "backend/fraud_detection_service/models/fraud_model.pkl"
    dump(model, path)
    print({"saved": path})


if __name__ == "__main__":
    main()



