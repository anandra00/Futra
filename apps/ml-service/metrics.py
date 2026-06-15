# Shared metrics dictionary to avoid circular imports between main.py and submodules
METRICS = {
    "http_requests_total": 0,
    "http_request_latency_seconds_sum": 0.0,
    "prediction_requests_total": 0,
    "db_hits_total": 0,
    "db_misses_total": 0,
    "model_training_latency_seconds_sum": 0.0,
    "model_trainings_total": 0,
    "rate_limited_requests_total": 0,
}
