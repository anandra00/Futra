# Development Roadmap & Monetization

## 1. Development Roadmap (6 Months to MVP)

### Phase 1: Foundation & Data (Month 1 - 2)
*   **Goal:** Infrastruktur dasar berjalan dan data masuk secara konsisten.
*   Setup Repositories, CI/CD pipeline, Cloud Infrastructure.
*   Pembuatan Database Schema dan deployment PostgreSQL & TimescaleDB.
*   Integrasi Third-party API (Polygon, Yahoo Finance).
*   Membangun Data Ingestion Pipeline (Airflow/Cron).

### Phase 2: Backend Core & ML Training (Month 3 - 4)
*   **Goal:** Core logic bisnis siap dan Model AI versi 1 di-deploy.
*   Membangun NestJS API (Auth, Watchlist, Portfolio).
*   Data Scientist melakukan Feature Engineering dan melatih model MVP (XGBoost + LSTM sederhana).
*   Membangun FastAPI Inference service dan menyambungkannya ke model registry (MLflow).

### Phase 3: Frontend & Integration (Month 4 - 5)
*   **Goal:** UI/UX interaktif siap digunakan.
*   Development Next.js web application.
*   Integrasi TradingView Lightweight Charts.
*   Menyambungkan Frontend dengan NestJS dan FastAPI.
*   Implementasi WebSockets untuk update harga (opsional jika waktu cukup).

### Phase 4: Testing, Polish & Launch (Month 6)
*   **Goal:** Production-ready dan stabil.
*   End-to-End Testing (Cypress) & Load Testing (k6).
*   Security Audit dan fixing vulnerabilities.
*   Private Beta testing ke 100 user awal.
*   **Public MVP Launch.**

---

## 2. Monetization Strategy

Aplikasi Futra akan menggunakan model **Freemium** untuk memaksimalkan adopsi user sambil mengkonversi power-user menjadi pelanggan berbayar.

### Tier 1: Basic (Free)
*   **Target:** Menarik user acquisition (The Beginners).
*   **Fitur:**
    *   End of Day (EOD) Market Data (Delayed).
    *   Maksimal 1 Watchlist (max 10 saham).
    *   3 AI Predictions per hari (Hanya trend direction, tanpa exact target).
    *   Basic Charting & Indikator.

### Tier 2: Futra Pro ($19.99 / month)
*   **Target:** Intermediate & Swing Traders.
*   **Fitur:**
    *   Real-time Market Data (1-minute resolution).
    *   Unlimited Watchlists & Price Alerts (SMS/Push Notification).
    *   Unlimited AI Predictions dengan Detailed Metrics (Confidence Score, Price Bounds).
    *   Sentiment Analysis on News.
    *   No Ads.

### Tier 3: Futra Quant ($49.99 / month)
*   **Target:** Advanced Users / Data Geeks.
*   **Fitur:**
    *   Semua fitur Pro.
    *   Akses ke API Futra (bisa diintegrasikan ke script Python pribadi).
    *   Portfolio Risk Analytics.
    *   Strategy Backtester Module.
    *   Export raw data ke CSV/Excel.

### Additional Revenue Stream (Future)
*   **Brokerage Integration:** Mendapatkan komisi (Affiliate/PFOF) jika user mengeksekusi trade langsung dari platform Futra melalui partner broker (misal: Interactive Brokers / Alpaca API).