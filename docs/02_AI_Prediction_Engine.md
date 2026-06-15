# AI Prediction Engine Design

Bagian ini merinci arsitektur, pipeline, dan strategi pemodelan Machine Learning untuk aplikasi Futra.

## 1. Data Source Evaluation

Untuk MVP dan produksi, kita membutuhkan data harga (OHLCV), fundamental, dan berita.

| Provider | Pricing | Latency/Real-time | Limitation | Reliability | Rekomendasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Yahoo Finance** | Gratis (via `yfinance`) | Delayed 15m | Tidak ada SLA, rentan block IP | Menengah | **MVP / Dev (Backtesting)** |
| **Alpha Vantage** | Freemium ($50/mo for premium) | Real-time (Pro) | 5-500 API calls/min | Tinggi | **Bagus untuk MVP** |
| **Polygon.io** | Berbayar (Mulai $29/mo) | Ultra-low latency | Mahal untuk level granular | Sangat Tinggi | **Production (Top Tier)** |
| **Finnhub** | Freemium | Real-time (US) | Rate limit di tier gratis | Tinggi | **Production (News & Sentiment)** |

**Keputusan Arsitektur Data:**
*   **Historical Data & Training:** Yahoo Finance (diambil via batch pipeline).
*   **Live Price & Inference (Production):** Polygon.io (untuk OHLCV akurat) + Finnhub (untuk News Sentiment).

## 2. Data Pipeline Architecture

Pipeline dibangun menggunakan pendekatan **ETL (Extract, Transform, Load)** terotomatisasi.

1.  **Ingestion (Extract):**
    *   Cron job harian (Airflow / GitHub Actions) menarik data EOD (End of Day) untuk semua ticker dalam universe (misal: S&P 500).
    *   Streaming ingestion (Kafka/Redis) untuk harga live selama market open.
2.  **Cleaning (Transform - Step 1):**
    *   Handling missing values (Forward fill / Interpolation).
    *   Corporate action adjustments (Stock splits, Dividends).
3.  **Feature Engineering (Transform - Step 2):**
    *   Menghitung indikator teknikal dari raw OHLCV.
    *   NLP pipeline memproses artikel berita menjadi sentiment score (-1.0 to 1.0).
    *   Penyimpanan ke **Feature Store** (Redis / TimescaleDB).
4.  **Training & Evaluation:**
    *   Retraining model secara periodik (Mingguan/Bulanan) menggunakan MLflow untuk tracking eksperimen.
5.  **Inference:**
    *   FastAPI endpoint menerima ticker -> mengambil feature terbaru dari Feature Store -> Model Predict -> Return JSON ke Frontend.

## 3. Machine Learning Model Selection

Tugas utama adalah **Time-Series Forecasting** dan **Binary/Multi-class Classification** (Directional trend).

### Traditional Machine Learning
*   **Linear/Logistic Regression:** Terlalu sederhana, gagal menangkap pola non-linear pasar.
*   **Random Forest:** Bagus, robust terhadap overfitting, tapi kurang optimal mengekstrapolasi tren di luar data historis.
*   **XGBoost / LightGBM:** Sangat cepat, highly accurate untuk tabular data (technical indicators). Sangat baik dalam mendeteksi pola dari ratusan fitur teknikal.

### Deep Learning
*   **LSTM (Long Short-Term Memory):** Standar industri untuk time-series karena kemampuannya mengingat context jangka panjang. Rentan terhadap noise market (overfitting).
*   **GRU (Gated Recurrent Unit):** Mirip LSTM tapi komputasi lebih ringan dan cepat.
*   **Transformer Time Series (Temporal Fusion Transformer):** SOTA (State of the Art), bisa menggabungkan data statis (sektor), dinamis (harga), dan teks. Sangat kompleks dan mahal untuk di-train.

**Rekomendasi Model untuk MVP:**
Gunakan pendekatan **Ensemble Hybrid**:
1.  **Model 1 (XGBoost):** Dilatih menggunakan *engineered features* (Technical Indicators + Sentiment) untuk memprediksi probabilitas naik/turun (Directional Classification).
2.  **Model 2 (LSTM):** Dilatih murni pada sekuens harga historis (OHLCV) selama 60 hari terakhir untuk memprediksi harga eksak H+1.
3.  **Meta-Learner:** Menggabungkan output keduanya untuk memberikan rentang harga dan Confidence Score.

## 4. Feature Engineering

Fitur yang diekstrak sangat krusial. AI di finance bertumpu pada fitur yang baik (Alpha).

1.  **Lag Features:** Harga Close pada t-1, t-2, t-5.
2.  **Momentum Indicators:**
    *   RSI (Relative Strength Index) 14-day.
    *   MACD & Signal Line.
    *   Stochastic Oscillator.
3.  **Trend & Volatility:**
    *   Distance to SMA 20, 50, 200 (sebagai persentase).
    *   Bollinger Band Width (Volatility squeeze).
    *   ATR (Average True Range).
4.  **Volume Indicators:**
    *   Volume Spike (Volume hari ini / Rata-rata Volume 20 hari).
    *   OBV (On-Balance Volume).
5.  **Alternative Data:**
    *   **Sentiment Score:** Rata-rata compound score (VADER/FinBERT) dari berita dalam 24 jam terakhir.
    *   Day of Week effect (Senin, Jumat).

## 5. Model Evaluation Metrics

Karena ini aplikasi finansial, kita tidak bisa hanya menggunakan akurasi tradisional.

1.  **Directional Accuracy (DA):** Persentase tebakan arah yang benar (Naik/Turun). Ini **metrik terpenting**. DA > 55% sudah dianggap sangat menguntungkan secara statistik.
2.  **RMSE (Root Mean Square Error):** Mengukur seberapa meleset prediksi harga eksaknya, memberikan penalti besar untuk error yang ekstrim.
3.  **MAPE (Mean Absolute Percentage Error):** Memberikan error dalam bentuk persentase (misal: prediksi meleset 2% dari harga asli). Cocok untuk membandingkan performa model antar saham yang harganya berbeda jauh (misal AAPL di $170 vs AMZN di $130).
4.  **Sharpe Ratio (pada Backtest):** Jika model digunakan untuk trading otomatis, berapa risk-adjusted return yang dihasilkan.