import os
import time
import datetime
import sqlite3
import threading
import pandas as pd
import yfinance as yf
from typing import List, Dict, Any, Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "stock_data.db")

# List of bluechip tickers to sync daily
SYNC_TICKERS = [
    "BBCA.JK", "BBRI.JK", "BMRI.JK", "BBNI.JK", "GOTO.JK",
    "TLKM.JK", "ANTM.JK", "ADRO.JK", "ASII.JK", "UNVR.JK",
    "ICBP.JK", "KLBF.JK", "PTBA.JK", "ISAT.JK", "BRIS.JK",
]

# PERSISTENT MEMORY CACHE
CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_EXPIRY = 1800 # 30 mins cache to keep data fresh but avoid yfinance rate limits

def clean_expired_cache():
    now = time.time()
    expired_keys = [k for k, v in CACHE.items() if now - v['timestamp'] >= CACHE_EXPIRY]
    for k in expired_keys:
        del CACHE[k]

def get_from_cache(key: str) -> Optional[Any]:
    if key in CACHE:
        item = CACHE[key]
        if time.time() - item['timestamp'] < CACHE_EXPIRY:
            return item['data']
    return None

def set_to_cache(key: str, data: Any):
    clean_expired_cache()
    if len(CACHE) >= 300:
        # Evict oldest 100 cache items to prevent memory growth leaks
        sorted_items = sorted(CACHE.items(), key=lambda x: x[1]['timestamp'])
        for k, _ in sorted_items[:100]:
            del CACHE[k]
    CACHE[key] = {'data': data, 'timestamp': time.time()}

def _get_db_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def _init_db():
    """Initialize the SQLite database schema on startup."""
    conn = _get_db_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS stock_prices (
            ticker TEXT NOT NULL,
            date TEXT NOT NULL,
            open REAL,
            high REAL,
            low REAL,
            close REAL,
            volume REAL,
            PRIMARY KEY (ticker, date)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS sync_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticker TEXT NOT NULL,
            synced_at TEXT NOT NULL,
            rows_synced INTEGER DEFAULT 0
        )
    """)
    conn.commit()
    conn.close()
    print(f"[DB] SQLite database initialized at {DB_PATH}")

def db_upsert_prices(ticker: str, df: pd.DataFrame) -> int:
    """Insert or replace OHLCV data for a ticker into the local database."""
    if df.empty:
        return 0
    conn = _get_db_conn()
    rows = 0
    for date_idx, row in df.iterrows():
        try:
            conn.execute(
                "INSERT OR REPLACE INTO stock_prices (ticker, date, open, high, low, close, volume) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (
                    ticker,
                    date_idx.strftime("%Y-%m-%d"),
                    round(float(row.get('Open', 0)), 2),
                    round(float(row.get('High', 0)), 2),
                    round(float(row.get('Low', 0)), 2),
                    round(float(row.get('Close', 0)), 2),
                    float(row.get('Volume', 0)),
                )
            )
            rows += 1
        except Exception:
            pass
    conn.commit()
    # Log the sync event
    conn.execute(
        "INSERT INTO sync_log (ticker, synced_at, rows_synced) VALUES (?, ?, ?)",
        (ticker, datetime.datetime.now().isoformat(), rows)
    )
    conn.commit()
    conn.close()
    return rows

def db_get_history(ticker: str, days: int = 90) -> List[Dict[str, Any]]:
    """Fetch historical close prices from the local SQLite database."""
    conn = _get_db_conn()
    cutoff = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    cursor = conn.execute(
        "SELECT date, close FROM stock_prices WHERE ticker = ? AND date >= ? ORDER BY date ASC",
        (ticker, cutoff)
    )
    rows = [{"date": r["date"], "close": r["close"]} for r in cursor.fetchall()]
    conn.close()
    return rows

def db_get_ohlcv(ticker: str, days: int = 500) -> pd.DataFrame:
    """Fetch full OHLCV DataFrame from the local SQLite database for ML training."""
    conn = _get_db_conn()
    cutoff = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    cursor = conn.execute(
        "SELECT date, open, high, low, close, volume FROM stock_prices WHERE ticker = ? AND date >= ? ORDER BY date ASC",
        (ticker, cutoff)
    )
    rows = cursor.fetchall()
    conn.close()
    if not rows:
        return pd.DataFrame()
    data = []
    for r in rows:
        data.append({
            "Date": pd.Timestamp(r["date"]),
            "Open": r["open"],
            "High": r["high"],
            "Low": r["low"],
            "Close": r["close"],
            "Volume": r["volume"],
        })
    df = pd.DataFrame(data)
    df.set_index("Date", inplace=True)
    return df

def db_get_last_sync(ticker: str) -> Optional[str]:
    """Get the last sync timestamp for a ticker."""
    conn = _get_db_conn()
    cursor = conn.execute(
        "SELECT synced_at FROM sync_log WHERE ticker = ? ORDER BY id DESC LIMIT 1",
        (ticker,)
    )
    row = cursor.fetchone()
    conn.close()
    return row["synced_at"] if row else None

def _sync_single_ticker(ticker: str, period: str = "2y") -> int:
    """Download and store OHLCV data for a single ticker."""
    try:
        data = yf.download(ticker, period=period, progress=False, multi_level_index=False)
        if not data.empty:
            rows = db_upsert_prices(ticker, data)
            print(f"[SYNC] {ticker}: {rows} rows synced.")
            return rows
    except Exception as e:
        print(f"[SYNC ERROR] {ticker}: {str(e)}")
    return 0

def _run_full_sync():
    """Sync all bluechip tickers. Called by background scheduler."""
    print(f"[SYNC] Starting full data sync for {len(SYNC_TICKERS)} tickers at {datetime.datetime.now().isoformat()}")
    total = 0
    for ticker in SYNC_TICKERS:
        total += _sync_single_ticker(ticker, period="2y")
        time.sleep(1)  # Rate limit protection between downloads
    print(f"[SYNC] Full sync complete. Total rows synced: {total}")

def _background_sync_scheduler():
    """
    Daemon thread that checks the clock every 60 seconds.
    Triggers a full data sync at 18:00 WIB (UTC+7) daily after IDX market close.
    Also runs an initial sync on startup if the database is empty.
    """
    # Initial sync: if db is empty, sync immediately
    conn = _get_db_conn()
    count = conn.execute("SELECT COUNT(*) FROM stock_prices").fetchone()[0]
    conn.close()
    if count == 0:
        print("[SYNC] Database empty. Running initial data sync...")
        _run_full_sync()
    
    last_sync_day = None
    while True:
        try:
            now = datetime.datetime.now()  # Local time
            current_day = now.date()
            
            # Trigger sync at or after 18:00 WIB, once per day
            if now.hour >= 18 and last_sync_day != current_day:
                _run_full_sync()
                last_sync_day = current_day
        except Exception as e:
            print(f"[SYNC SCHEDULER ERROR] {str(e)}")
        
        time.sleep(60)  # Check every 60 seconds

# Initialize database and start sync scheduler thread
_init_db()
_sync_thread = threading.Thread(target=_background_sync_scheduler, daemon=True)
_sync_thread.start()
