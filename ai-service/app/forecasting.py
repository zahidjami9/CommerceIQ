from datetime import date, timedelta
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

MODEL_VERSION = "random-forest-lag-v1"
MIN_DAYS = 42
MIN_NONZERO_DAYS = 8

def features(history, day):
    return [history[-1], history[-7], history[-14], np.mean(history[-7:]),
            np.mean(history[-14:]), day.weekday(), day.month]

def fit(values, dates, end):
    x = [features(values[:i], dates[i]) for i in range(14, end)]
    model = RandomForestRegressor(n_estimators=100, max_depth=8, min_samples_leaf=2,
                                  random_state=42, n_jobs=1)
    model.fit(x, values[14:end])
    return model

def metrics(actual, predicted):
    return {"mae": round(float(mean_absolute_error(actual, predicted)), 4),
            "rmse": round(float(np.sqrt(mean_squared_error(actual, predicted))), 4)}

def forecast(values, start, horizon):
    n = len(values)
    if n < MIN_DAYS or sum(v > 0 for v in values) < MIN_NONZERO_DAYS:
        return {"status": "INSUFFICIENT_DATA", "historyDays": n,
                "nonzeroDays": sum(v > 0 for v in values), "minDays": MIN_DAYS,
                "minNonzeroDays": MIN_NONZERO_DAYS}
    dates = [start + timedelta(days=i) for i in range(n)]
    holdout = min(30, max(14, n // 5))
    split = n - holdout
    model = fit(values, dates, split)
    # Fixed training cutoff; actual past observations are available for each
    # one-step holdout prediction. No current/future target enters features.
    rf = [max(0, float(model.predict([features(values[:i], dates[i])])[0]))
          for i in range(split, n)]
    baseline = [float(np.mean(values[i-7:i])) for i in range(split, n)]
    evaluation = {"randomForest": metrics(values[split:], rf),
                  "movingAverage": metrics(values[split:], baseline),
                  "testDays": holdout, "trainingDays": split,
                  "method": "Chronological one-step holdout"}
    model = fit(values, dates, n)
    rolling = list(values)
    result = []
    for i in range(horizon):
        day = start + timedelta(days=n+i)
        demand = round(max(0, float(model.predict([features(rolling, day)])[0])), 2)
        rolling.append(demand)
        result.append({"date": day.isoformat(), "demand": demand})
    return {"status": "READY", "modelVersion": MODEL_VERSION, "evaluation": evaluation,
            "historyDays": n, "nonzeroDays": sum(v > 0 for v in values), "forecast": result}
