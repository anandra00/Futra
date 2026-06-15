import os
import json
import time
import datetime
import pandas as pd
import numpy as np
from xgboost import XGBRegressor, XGBClassifier
from typing import List, Dict, Any, Tuple, Optional
from metrics import METRICS

# Original features
BASE_FEATURES = [
    'RSI', 'MACD', 'Signal', 'MACD_Hist',
    'BB_Width', 'BB_Position',
    'EMA_Cross', 'Price_vs_EMA21',
    'Volatility', 'Volatility_20',
    'Stoch_K', 'Stoch_D',
    'Volume_Ratio',
    'Return_1d', 'Return_3d', 'Return_5d', 'Return_10d', 'Return_20d',
    'ROC_5', 'ROC_10',
    'Williams_R', 'ATR_Pct', 'OBV_Trend',
    'Close_vs_MA50', 'Close_vs_MA200',
    'Day_Sin', 'Day_Cos',
    'Close_Lag1', 'Close_Lag2',
]

# Enhanced features for real ML
ENHANCED_FEATURES = [
    'Vol_Regime',         # Volatility regime (expanding/contracting)
    'Momentum_Persist',   # Return autocorrelation
    'Efficiency_Ratio',   # Kaufman price efficiency
    'Return_Skew',        # Tail risk signal
    'Return_Kurt',        # Extreme move likelihood
    'VWAP_Dev',           # VWAP deviation %
    'ADX',                # Trend strength
    'Mean_Rev_Z',         # Mean reversion z-score
    'Vol_Price_Div',      # Volume-price divergence
    'HH_LL',              # Higher-high / lower-low pattern
]

FEATURES = BASE_FEATURES + ENHANCED_FEATURES


def _get_safe_features(df: pd.DataFrame) -> List[str]:
    """Return only features that exist in the DataFrame to handle backward compatibility."""
    return [f for f in FEATURES if f in df.columns]


def walk_forward_validation(X: pd.DataFrame, y_reg: pd.Series, days_ahead: int, current_price: float) -> Tuple[float, float]:
    """
    Honest walk-forward out-of-sample validation.
    
    Anti-bias design:
    1. Fixed-size training window (not expanding) — prevents accuracy inflation as data grows
    2. No feature selection inside validation — uses the same features given to it
    3. Gap between train and test = days_ahead to prevent autocorrelation leakage
    4. Uses the LAST 60 trading days as test zone, slides through 1 day at a time
    5. Reports raw accuracy without any capping or floors
    
    Returns (direction_accuracy_percentage, mean_absolute_error)
    """
    n = len(X)
    
    if n < 80:
        return 50.0, current_price * 0.02  # Not enough data, return coin-flip baseline

    # === Fixed rolling window validation ===
    # Train window: fixed at 200 days (or 70% of data if less available)
    # Test: 1 day at a time, sliding through last 30 days
    # Gap: days_ahead (prevents look-ahead from overlapping target)
    
    train_window = min(200, int(n * 0.7))
    test_zone_size = min(30, n - train_window - days_ahead - 10)
    gap = max(1, days_ahead)
    
    if test_zone_size < 5:
        return 50.0, current_price * 0.02
    
    correct = 0
    total = 0
    maes = []
    
    y_class = (y_reg > 0).astype(int)
    
    # Slide through test zone: each iteration trains on a FIXED-SIZE window
    for test_offset in range(test_zone_size):
        test_idx = n - test_zone_size + test_offset
        train_end = test_idx - gap
        train_start = max(0, train_end - train_window)
        
        if train_end - train_start < 30 or test_idx >= n:
            continue
        
        X_train = X.iloc[train_start:train_end]
        y_train_reg = y_reg.iloc[train_start:train_end]
        y_train_class = y_class.iloc[train_start:train_end]
        
        X_test = X.iloc[[test_idx]]
        y_test = float(y_reg.iloc[test_idx])
        
        # Need both classes in training
        if len(y_train_class.unique()) < 2:
            continue
            
        try:
            # Lightweight model for validation speed
            val_reg = XGBRegressor(
                n_estimators=50, learning_rate=0.03, max_depth=3,
                subsample=0.75, colsample_bytree=0.7,
                gamma=0.2, reg_alpha=0.3, reg_lambda=2.5,
                min_child_weight=8, random_state=42, n_jobs=-1
            )
            val_cls = XGBClassifier(
                n_estimators=50, learning_rate=0.03, max_depth=3,
                subsample=0.75, colsample_bytree=0.7,
                gamma=0.2, reg_alpha=0.3, reg_lambda=2.5,
                min_child_weight=8, random_state=42, n_jobs=-1,
                use_label_encoder=False, eval_metric='logloss'
            )
            
            val_reg.fit(X_train, y_train_reg)
            val_cls.fit(X_train, y_train_class)
            
            pred_ret = float(val_reg.predict(X_test)[0])
            pred_prob = float(val_cls.predict_proba(X_test)[0][1])
            
            pred_dir = pred_prob > 0.5
            actual_dir = y_test > 0
            
            # Align magnitude with direction
            if pred_dir:
                pred_ret = abs(pred_ret)
            else:
                pred_ret = -abs(pred_ret)
            
            ref_price = current_price  # Use current price as reference
            actual_price = ref_price * (1 + y_test)
            pred_price = ref_price * (1 + pred_ret)
            
            if actual_dir == pred_dir:
                correct += 1
            total += 1
            maes.append(abs(actual_price - pred_price))
        except Exception:
            pass

    if total == 0:
        return 50.0, current_price * 0.02
    
    direction_accuracy = (correct / total) * 100
    mae = sum(maes) / len(maes)
    
    # NO capping, NO flooring — raw honest metrics
    # The only safety: if somehow < 0 or > 100, clip to valid range
    direction_accuracy = max(0.0, min(100.0, direction_accuracy))
    
    return round(direction_accuracy, 1), round(mae, 2)


def _adaptive_hyperparams(X: pd.DataFrame, y_reg: pd.Series, days_ahead: int) -> dict:
    """
    Select hyperparameters based on data characteristics.
    More data → deeper trees, less regularization.
    Higher volatility → stronger regularization.
    Longer horizon → more conservative.
    """
    n_samples = len(X)
    volatility = y_reg.std() if len(y_reg) > 0 else 0.02
    
    # Base config — conservative defaults
    params = {
        'n_estimators': 120,
        'learning_rate': 0.025,
        'max_depth': 4,
        'subsample': 0.8,
        'colsample_bytree': 0.75,
        'gamma': 0.15,
        'reg_alpha': 0.2,
        'reg_lambda': 1.5,
        'min_child_weight': 5,
        'random_state': 42,
        'n_jobs': -1,
    }
    
    # Adapt to data size
    if n_samples > 400:
        params['n_estimators'] = 200
        params['max_depth'] = 5
        params['min_child_weight'] = 3
    elif n_samples < 100:
        params['n_estimators'] = 60
        params['max_depth'] = 3
        params['min_child_weight'] = 10
        params['reg_lambda'] = 3.0
    
    # Adapt to volatility — high vol needs more regularization
    if volatility > 0.03:
        params['gamma'] = 0.3
        params['reg_alpha'] = 0.5
        params['reg_lambda'] = 3.0
        params['learning_rate'] = 0.015
    
    # Adapt to horizon — longer horizon needs more conservative model
    if days_ahead >= 10:
        params['max_depth'] = min(params['max_depth'], 3)
        params['n_estimators'] = max(params['n_estimators'], 150)
        params['reg_lambda'] = max(params['reg_lambda'], 2.0)
    
    return params


def _feature_selection_on_train_only(
    X_train: pd.DataFrame, 
    y_train: pd.Series, 
    feature_names: List[str], 
    threshold: float = 0.01
) -> List[str]:
    """
    Feature selection using ONLY training data — never touches test/validation.
    This prevents feature selection leakage which inflates accuracy.
    """
    if len(X_train) < 50:
        return feature_names
    
    try:
        quick_model = XGBRegressor(
            n_estimators=30, max_depth=3, learning_rate=0.1,
            random_state=42, n_jobs=-1
        )
        quick_model.fit(X_train[feature_names], y_train)
        
        importances = quick_model.feature_importances_
        selected = [f for f, imp in zip(feature_names, importances) if imp >= threshold]
        
        # Always keep at least half the features
        if len(selected) < len(feature_names) // 2:
            sorted_feats = sorted(zip(feature_names, importances), key=lambda x: x[1], reverse=True)
            selected = [f for f, _ in sorted_feats[:len(feature_names) // 2]]
        
        return selected if len(selected) >= 5 else feature_names
    except Exception:
        return feature_names


def predict_horizon(
    ticker: str, 
    df: pd.DataFrame, 
    days_ahead: int
) -> Tuple[float, float, float, str, List[Dict[str, Any]]]:
    """
    Train and predict for a specific horizon using the Enhanced Hybrid model.
    
    Anti-bias design:
    - Feature selection uses ONLY training data (80% split), never validation
    - Walk-forward validation uses FIXED window size (not expanding)
    - Confidence reflects genuine out-of-sample direction accuracy
    - No artificial accuracy inflation
    
    Returns: (predicted_price, confidence_score, standard_deviation, trend_direction, feature_importance)
    """
    current_price = float(df['Close'].iloc[-1])
    ml_df = df.dropna().copy()
    
    available_features = _get_safe_features(ml_df)
    if len(available_features) < 10:
        return current_price, 50.0, current_price * 0.02, "neutral", []
    
    X = ml_df[available_features]
    
    future_price = ml_df['Close'].shift(-days_ahead)
    return_target = (future_price - ml_df['Close']) / ml_df['Close']
    
    valid_idx = return_target.notna()
    h_X = X[valid_idx]
    h_y_reg = return_target[valid_idx]
    h_y_class = (h_y_reg > 0).astype(int)
    
    if len(h_X) < 30:
        trend = "bullish" if h_y_reg.iloc[-5:].mean() > 0 else "bearish"
        pred = current_price * (1 + h_y_reg.mean()) if len(h_y_reg) > 0 else current_price
        return pred, 50.0, current_price * 0.03, trend, []
    
    # === ANTI-LEAKAGE: Split BEFORE feature selection ===
    # Use first 80% for feature selection, then apply selected features to full train set
    split_idx = int(len(h_X) * 0.8)
    X_fs_train = h_X.iloc[:split_idx]
    y_fs_train = h_y_reg.iloc[:split_idx]
    
    selected_features = _feature_selection_on_train_only(X_fs_train, y_fs_train, available_features)
    
    # Apply selected features to full dataset
    h_X = h_X[selected_features]
    
    os.makedirs("models", exist_ok=True)
    model_reg_file = f"models/{ticker}_{days_ahead}d_v5_reg.ubj"
    model_class_file = f"models/{ticker}_{days_ahead}d_v5_class.ubj"
    meta_file = f"models/{ticker}_{days_ahead}d_v5_meta.json"
    
    # Adaptive hyperparameters
    hp = _adaptive_hyperparams(h_X, h_y_reg, days_ahead)
    
    model_reg = XGBRegressor(**hp)
    
    hp_class = hp.copy()
    hp_class['use_label_encoder'] = False
    hp_class['eval_metric'] = 'logloss'
    model_class = XGBClassifier(**hp_class)
    
    use_cached_model = False
    if os.path.exists(model_reg_file) and os.path.exists(model_class_file):
        try:
            mtime = datetime.date.fromtimestamp(os.path.getmtime(model_reg_file))
            if mtime == datetime.date.today():
                use_cached_model = True
        except Exception:
            pass
    
    conf = 50.0
    mae = current_price * 0.02
    feat_imp = []
    
    if use_cached_model and os.path.exists(meta_file):
        try:
            model_reg.load_model(model_reg_file)
            model_class.load_model(model_class_file)
            with open(meta_file, 'r') as f:
                meta = json.load(f)
            conf = meta.get("confidence", 50.0)
            mae = meta.get("mae", current_price * 0.02)
            feat_imp = meta.get("feature_importance", [])
            cached_feats = meta.get("selected_features", selected_features)
            # Verify cached features still exist
            safe_feats = [f for f in cached_feats if f in ml_df.columns]
            if safe_feats:
                selected_features = safe_feats
                h_X = X[valid_idx][selected_features]
        except Exception:
            use_cached_model = False
    
    if not use_cached_model:
        train_start = time.time()
        
        # Ensure class balance
        if len(h_y_class.unique()) < 2:
            trend = "bullish" if h_y_reg.mean() > 0 else "bearish"
            return current_price, 50.0, current_price * 0.02, trend, []
        
        model_reg.fit(h_X, h_y_reg)
        model_class.fit(h_X, h_y_class)
        train_duration = time.time() - train_start
        
        METRICS["model_trainings_total"] += 1
        METRICS["model_training_latency_seconds_sum"] += train_duration
        
        model_reg.save_model(model_reg_file)
        model_class.save_model(model_class_file)
        
        # === HONEST VALIDATION ===
        # Walk-forward with fixed window — accuracy won't inflate as data grows
        conf, mae = walk_forward_validation(h_X, h_y_reg, days_ahead, current_price)
        
        # Feature importance via gain
        try:
            booster = model_class.get_booster()
            importance_gain = booster.get_score(importance_type='gain')
            total_gain = sum(importance_gain.values()) if importance_gain else 1.0
            feat_imp = []
            for feat in selected_features:
                gain = importance_gain.get(feat, 0.0)
                weight_pct = (gain / total_gain) * 100.0
                feat_imp.append({"feature": feat, "weight": round(weight_pct, 2)})
            feat_imp = sorted(feat_imp, key=lambda x: x['weight'], reverse=True)
        except Exception:
            feat_imp = [{"feature": f, "weight": round(100.0/len(selected_features), 2)} for f in selected_features]
        
        # Save metadata
        try:
            with open(meta_file, 'w') as f:
                json.dump({
                    "confidence": conf,
                    "mae": mae,
                    "feature_importance": feat_imp,
                    "selected_features": selected_features,
                    "n_train_samples": len(h_X),
                    "train_window_used": min(200, int(len(h_X) * 0.7)),
                    "validation_method": "fixed-window-walk-forward",
                    "hyperparams": {k: v for k, v in hp.items() if k != 'n_jobs'},
                    "updated_at": datetime.date.today().isoformat()
                }, f, indent=2)
        except Exception:
            pass
    
    # === PREDICTION ===
    latest_row = df.iloc[-1:]
    safe_feats = [f for f in selected_features if f in latest_row.columns]
    latest_feat = latest_row[safe_feats]
    
    pred_return = float(model_reg.predict(latest_feat)[0])
    pred_prob = float(model_class.predict_proba(latest_feat)[0][1])
    
    # Ensemble: direction from classifier, magnitude from regressor
    trend_dir = "bullish" if pred_prob > 0.5 else "bearish"
    
    # Confidence-weighted magnitude
    confidence_weight = abs(pred_prob - 0.5) * 2  # 0 to 1
    
    if trend_dir == "bullish":
        pred_return = abs(pred_return)
    else:
        pred_return = -abs(pred_return)
    
    # Scale prediction by classifier confidence — uncertain predictions are dampened
    pred_return = pred_return * (0.4 + 0.6 * confidence_weight)
    
    pred = float(current_price * (1 + pred_return))
    
    # Standard deviation: use historical return volatility scaled by sqrt(horizon)
    std_val = h_y_reg.std()
    if pd.isna(std_val):
        std_val = 0.02
    std = float(current_price * std_val * (days_ahead ** 0.5))
    
    return pred, conf, std, trend_dir, feat_imp
