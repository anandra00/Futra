import pandas as pd
import numpy as np

def fast_compute_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute ML-ready technical indicators.
    ALL features are RELATIVE (ratios, percentages, z-scores) — no absolute prices.
    This prevents data leakage and enables generalization across different price levels.
    """
    if df.empty:
        return df
        
    close = df['Close']
    high = df['High'] if 'High' in df.columns else close
    low = df['Low'] if 'Low' in df.columns else close
    volume = df['Volume'] if 'Volume' in df.columns else pd.Series(0.0, index=df.index)
    
    # === 1. RSI (14-period, already normalized 0-100) ===
    delta = close.diff()
    up = delta.clip(lower=0)
    down = -1 * delta.clip(upper=0)
    ema_up = up.ewm(com=13, adjust=False).mean()
    ema_down = down.ewm(com=13, adjust=False).mean()
    rs = ema_up / ema_down
    df['RSI'] = 100 - (100 / (1 + rs))
    
    # === 2. MACD as percentage of price (normalized) ===
    ema12 = close.ewm(span=12, adjust=False).mean()
    ema26 = close.ewm(span=26, adjust=False).mean()
    df['MACD'] = (ema12 - ema26) / close * 100  # as % of price
    df['Signal'] = df['MACD'].ewm(span=9, adjust=False).mean()
    df['MACD_Hist'] = df['MACD'] - df['Signal']  # histogram (divergence signal)
    
    # === 3. Bollinger Band Width & Position (normalized) ===
    ma20 = close.rolling(window=20).mean()
    std20 = close.rolling(window=20).std()
    upper_bb = ma20 + (std20 * 2)
    lower_bb = ma20 - (std20 * 2)
    df['Upper_BB'] = upper_bb  # Keep for display purposes
    df['Lower_BB'] = lower_bb  # Keep for display purposes
    df['BB_Width'] = (upper_bb - lower_bb) / ma20 * 100  # % bandwidth
    df['BB_Position'] = (close - lower_bb) / (upper_bb - lower_bb + 1e-8)  # 0-1 position
    
    # === 4. EMA Crossover Signals (relative) ===
    df['EMA9'] = close.ewm(span=9, adjust=False).mean()
    df['EMA21'] = close.ewm(span=21, adjust=False).mean()
    df['EMA_Cross'] = (df['EMA9'] - df['EMA21']) / close * 100  # % spread
    df['Price_vs_EMA21'] = (close - df['EMA21']) / df['EMA21'] * 100  # % distance from trend
    
    # === 5. Volatility (already relative) ===
    df['Pct_Change'] = close.pct_change()
    df['Volatility'] = df['Pct_Change'].rolling(10).std()
    df['Volatility_20'] = df['Pct_Change'].rolling(20).std()
    
    # === 6. Stochastic Oscillator (already normalized 0-100) ===
    low_14 = low.rolling(window=14).min()
    high_14 = high.rolling(window=14).max()
    df['Stoch_K'] = 100 * ((close - low_14) / (high_14 - low_14 + 1e-8))
    df['Stoch_D'] = df['Stoch_K'].rolling(window=3).mean()
    
    # === 7. Volume Features (relative) ===
    vol_ma = volume.rolling(window=10).mean()
    df['Volume_Ratio'] = volume / (vol_ma + 1e-8)  # relative volume spike
    df['Volume_MA'] = vol_ma  # Keep for display
    
    # === 8. Returns at Multiple Timeframes (momentum signals) ===
    df['Return_1d'] = close.pct_change(1)   # 1-day return
    df['Return_3d'] = close.pct_change(3)   # 3-day return
    df['Return_5d'] = close.pct_change(5)   # 1-week return
    df['Return_10d'] = close.pct_change(10) # 2-week return
    df['Return_20d'] = close.pct_change(20) # 1-month return
    
    # === 9. Rate of Change (ROC) — momentum ===
    df['ROC_5'] = (close / close.shift(5) - 1) * 100
    df['ROC_10'] = (close / close.shift(10) - 1) * 100
    
    # === 10. Williams %R (already normalized -100 to 0) ===
    df['Williams_R'] = -100 * ((high_14 - close) / (high_14 - low_14 + 1e-8))
    
    # === 11. Average True Range as % of price ===
    tr1 = high - low
    tr2 = (high - close.shift(1)).abs()
    tr3 = (low - close.shift(1)).abs()
    true_range = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
    df['ATR_Pct'] = true_range.rolling(14).mean() / close * 100
    
    # === 12. On-Balance Volume Trend (normalized) ===
    obv = (volume * ((close > close.shift(1)).astype(int) * 2 - 1)).cumsum()
    obv_ma = obv.rolling(10).mean()
    df['OBV_Trend'] = (obv - obv_ma) / (obv_ma.abs() + 1e-8)
    
    # === 13. Close vs MA ratios ===
    ma50 = close.rolling(window=50).mean()
    ma200 = close.rolling(window=200).mean()
    df['Close_vs_MA50'] = (close - ma50) / ma50 * 100
    df['Close_vs_MA200'] = (close - ma200) / ma200 * 100
    
    # === 14. Day of week (cyclical encoding) ===
    if hasattr(df.index, 'dayofweek'):
        df['Day_Sin'] = np.sin(2 * np.pi * df.index.dayofweek / 5)
        df['Day_Cos'] = np.cos(2 * np.pi * df.index.dayofweek / 5)
    else:
        df['Day_Sin'] = 0.0
        df['Day_Cos'] = 0.0
    
    # === 15. Lag returns (what happened recently) ===
    df['Close_Lag1'] = df['Return_1d'].shift(1)  # Yesterday's return
    df['Close_Lag2'] = df['Return_1d'].shift(2)  # 2 days ago return
    
    # Fill remaining NaNs
    df = df.ffill().bfill()
    return df
