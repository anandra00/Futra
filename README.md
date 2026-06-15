<p align="center">
  <img src="https://img.shields.io/badge/Futra-AI%20Stock%20Prediction-00D4AA?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="Futra" />
</p>

<h1 align="center">🚀 Futra — AI-Powered IDX Stock Prediction Platform</h1>

<p align="center">
  <strong>Real-time machine learning predictions for Indonesia Stock Exchange (IDX) powered by XGBoost Hybrid Model with 39 engineered features.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js" />
  <img src="https://img.shields.io/badge/NestJS-10-E0234E?style=flat-square&logo=nestjs" />
  <img src="https://img.shields.io/badge/FastAPI-0.103-009688?style=flat-square&logo=fastapi" />
  <img src="https://img.shields.io/badge/XGBoost-2.0-blue?style=flat-square" />
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" />
</p>

---

## ✨ What is Futra?

**Futra** is a full-stack AI stock prediction platform built specifically for the **Indonesia Stock Exchange (IDX)**. It combines real-time market data from Yahoo Finance with a production-grade **Hybrid XGBoost ML engine** to deliver actionable stock predictions, technical analysis, and portfolio management tools.

> **Bukan prediksi asal-asalan.** Futra menggunakan 39 fitur teknikal termasuk regime detection, momentum persistence, dan volume-price divergence untuk menghasilkan prediksi yang realistis dan terukur.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    FUTRA PLATFORM                        │
├──────────────┬──────────────────┬────────────────────────┤
│   Frontend   │    Backend API   │     ML Service          │
│   Next.js    │    NestJS        │     FastAPI + XGBoost   │
│   Port 3000  │    Port 3001     │     Port 8002           │
├──────────────┴──────────────────┴────────────────────────┤
│                    Data Layer                             │
│         SQLite (Local) + Yahoo Finance (Live)             │
└─────────────────────────────────────────────────────────┘
```

### Monorepo Structure

```
Futra/
├── apps/
│   ├── web/              # Next.js 14 frontend (Neobrutalist UI)
│   ├── api/              # NestJS backend (stock data API)
│   └── ml-service/       # FastAPI ML engine (Python)
│       ├── main.py        # API endpoints & middleware
│       ├── predictor.py   # Hybrid XGBoost prediction engine
│       ├── indicators.py  # 39 technical indicator features
│       ├── scoring.py     # Technical recommendation engine
│       ├── database.py    # SQLite + background sync scheduler
│       └── models/        # Cached trained model files (.ubj)
└── package.json           # Workspace orchestration
```

---

## 🧠 ML Engine (v4)

The prediction engine uses a **Hybrid Model** approach combining:

| Component | Model | Purpose |
|-----------|-------|---------|
| **Direction** | `XGBClassifier` | Predicts bullish/bearish with probability |
| **Magnitude** | `XGBRegressor` | Predicts return percentage |
| **Ensemble** | Confidence-weighted blend | Direction × magnitude × classifier confidence |

### 39 Engineered Features

| Category | Features | Count |
|----------|----------|-------|
| **Momentum** | RSI, MACD, Signal, MACD_Hist, ROC_5, ROC_10, Stoch_K/D, Williams_%R | 10 |
| **Trend** | EMA_Cross, Price_vs_EMA21, Close_vs_MA50/200, ADX, Efficiency_Ratio | 6 |
| **Volatility** | BB_Width, BB_Position, Volatility_10/20, ATR_Pct, Vol_Regime | 6 |
| **Volume** | Volume_Ratio, OBV_Trend, VWAP_Dev, Vol_Price_Div | 4 |
| **Returns** | Return_1d/3d/5d/10d/20d, Close_Lag1/2 | 7 |
| **Statistical** | Return_Skew, Return_Kurt, Momentum_Persist, Mean_Rev_Z | 4 |
| **Pattern** | HH_LL (Higher-High/Lower-Low) | 1 |
| **Temporal** | Day_Sin, Day_Cos (cyclical encoding) | 2 |

> All features are **relative** (ratios, percentages, z-scores) — no absolute prices. This prevents data leakage and enables generalization across different price levels.

### Validation Method

- **Purged Walk-Forward Cross-Validation** with configurable gap
- Gap between train/test prevents look-ahead bias from autocorrelated features
- 5-fold expanding window validation
- Honest accuracy reporting (no artificial capping)

### Adaptive Hyperparameters

The model automatically adjusts based on:
- **Data size** → More data = deeper trees, less regularization
- **Volatility** → High vol = stronger regularization, lower learning rate
- **Forecast horizon** → Longer horizon = more conservative model

---

## 🎯 Features

### 📊 Stock Predictions
- **Multi-timeframe forecasts**: 1 Day, 1 Week, 1 Month
- Real-time price data from Yahoo Finance
- Confidence scores based on walk-forward validation
- Prediction ranges (upper/lower bounds)

### 📈 Technical Analysis
- RSI, MACD, Bollinger Bands, Stochastic Oscillator
- EMA crossover signals (Golden Cross / Death Cross)
- Automated BUY/SELL/HOLD recommendations with Indonesian explanations

### 🗞️ News & Sentiment
- Real-time news from Yahoo Finance
- Headline sentiment analysis (BULLISH/BEARISH/NEUTRAL)
- Indonesian-language sentiment labels

### 🔍 Stock Screener
- Filter IDX stocks by sector, performance, and technical signals
- Bluechip and small-cap categorization

### 📊 Sector Heatmap
- Visual sector performance overview
- Relative strength comparison

### 💼 Paper Trading
- Practice trading with virtual portfolio
- Track P&L without real money

### 🔔 Price Alerts
- Set custom price alerts for any IDX stock
- Threshold-based notifications

### 📉 Stock Comparison
- Compare multiple stocks side by side
- Relative performance charts

### 🎯 Model Accuracy (Backtest)
- Genuine walk-forward out-of-sample backtest
- Win rate, MAE, and error percentage per ticker
- `/v1/accuracy/backtest` endpoint for transparency

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+
- **Python** 3.10+
- **npm** 9+

### Installation

```bash
# Clone the repository
git clone https://github.com/anandra00/Futra.git
cd Futra

# Install Node.js dependencies
npm install

# Install Python ML dependencies
cd apps/ml-service
pip install -r requirements.txt
cd ../..
```

### Running

```bash
# Start all services (Web + API + ML)
npm run start:all
```

This launches:
- 🌐 **Web UI** → http://localhost:3000
- 🔧 **API Server** → http://localhost:3001
- 🧠 **ML Service** → http://localhost:8002

### Individual Services

```bash
# Frontend only
npm run dev:web

# Backend API only
npm run dev:api

# ML Service only
npm run dev:ml
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check & database status |
| `GET` | `/v1/predictions/{ticker}/latest` | AI prediction for a stock |
| `GET` | `/v1/stocks/{ticker}/history` | Historical price data |
| `GET` | `/v1/stocks/{ticker}/news` | Stock news with sentiment |
| `GET` | `/v1/market/overview` | Market overview for multiple tickers |
| `GET` | `/v1/accuracy/backtest` | Walk-forward backtest results |
| `GET` | `/metrics` | Prometheus-compatible metrics |

### Example Request

```bash
curl http://localhost:8002/v1/predictions/BBCA/latest
```

### Example Response

```json
{
  "ticker": "BBCA.JK",
  "target_date": "2026-06-16",
  "trend": "bullish",
  "predicted_close": 6290.17,
  "confidence_score": 76.0,
  "recommendation": "BUY",
  "recommendation_reason": "Model XGBoost memproyeksikan kenaikan harga...",
  "technical_summary": {
    "RSI": "50.9 (NETRAL)",
    "MACD": "BULLISH crossover",
    "EMA9_21": "BULLISH Golden Cross"
  },
  "feature_importance": [
    {"feature": "MACD", "weight": 4.94},
    {"feature": "Vol_Regime", "weight": 4.53},
    {"feature": "RSI", "weight": 4.50}
  ]
}
```

---

## 🗄️ Data Pipeline

1. **Background Sync**: Daemon thread syncs 15 bluechip tickers daily at 18:00 WIB
2. **SQLite Storage**: Local database for fast repeated queries
3. **In-Memory Cache**: 30-minute TTL cache with LRU eviction (max 300 entries)
4. **Rate Limiting**: 120 requests/minute per IP with automatic 429 responses
5. **Fallback**: Mock data generation when Yahoo Finance is unavailable

### Supported Tickers

BBCA, BBRI, BMRI, BBNI, GOTO, TLKM, ANTM, ADRO, ASII, UNVR, ICBP, KLBF, PTBA, ISAT, BRIS — and any valid IDX ticker with `.JK` suffix.

---

## 🛡️ Production Features

- ✅ **Rate Limiting** — 120 req/min per IP
- ✅ **Global Exception Handler** — Structured error responses
- ✅ **CORS Configuration** — Localhost origins whitelisted
- ✅ **Prometheus Metrics** — `/metrics` endpoint for monitoring
- ✅ **Winston Logging** — Structured JSON logs with rotation (5MB, 5 files)
- ✅ **Model Caching** — Daily retrain, cached `.ubj` files for instant serving
- ✅ **Input Validation** — Regex ticker validation on all endpoints
- ✅ **Graceful Fallbacks** — Mock data when external APIs are down

---

## 🧰 Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | Next.js | 14.x |
| Frontend Styling | CSS (Neobrutalist) | — |
| Backend API | NestJS | 10.x |
| ML Service | FastAPI | 0.103 |
| ML Model | XGBoost | 2.0 |
| Data Processing | pandas, NumPy | 2.1, 1.26 |
| Market Data | yfinance | 0.2.31 |
| Database | SQLite | 3.x |
| Language | TypeScript + Python | 5.x + 3.10+ |

---

## 📄 License

This project is for educational and research purposes. Stock predictions are not financial advice.

---

<p align="center">
  Built with 🔥 by <a href="https://github.com/anandra00">anandra00</a>
</p>
