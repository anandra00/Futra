# System & Database Architecture

## 1. High-Level Architecture Diagram

```text
[ Web App / Mobile App (Next.js / React Native) ]
        |
        | (HTTPS / REST API / WebSockets)
        |
[ NGINX / API Gateway / Cloudflare WAF ]
        |
        +-----------------------+------------------------+
        |                       |                        |
[ Auth Service ]       [ Business API ]           [ ML / AI API ]
(Node.js / NestJS)     (Node.js / NestJS)         (Python / FastAPI)
        |                       |                        |
        +-----------------------+                        |
        |                                                |
[ Main Database ] <----------> [ Redis Cache ] <---> [ Feature Store ]
(PostgreSQL)                   (Rate limits,         (TimescaleDB /
                                Session, Alerts)      Redis)
                                                         |
                                                         |
[ 3rd Party Data Providers ] <-------------------+ [ Data Pipeline ]
(Polygon.io, Finnhub, Yahoo)                       (Airflow / Celery)
```

## 2. Tech Stack Justification

### Frontend
*   **Pilihan:** Next.js (React) + Tailwind CSS + Zustand (State Management).
*   **Alasan:** Next.js memberikan keunggulan SEO (penting untuk landing page dan halaman detail saham), Server-Side Rendering untuk performa awal yang cepat, dan ekosistem React sangat mendukung library charting seperti TradingView Lightweight Charts atau Recharts.

### Backend (Microservices / Modular Monolith)
*   **Core Backend (User, Portofolio, Watchlist):** Node.js dengan NestJS.
    *   *Alasan:* TypeScript end-to-end, arsitektur enterprise-grade, sangat baik untuk I/O intensive operations seperti menangani request user dan WebSockets.
*   **AI & Data Backend:** Python dengan FastAPI.
    *   *Alasan:* Python adalah bahasa utama Machine Learning (Pandas, Scikit-Learn, PyTorch). FastAPI sangat cepat, asinkron, dan otomatis menghasilkan dokumentasi Swagger/OpenAPI.

### Database
*   **Relational DB:** PostgreSQL.
    *   *Alasan:* ACID compliance wajib untuk data transaksi, portofolio, dan user.
*   **Time-Series DB:** TimescaleDB (Ekstensi PostgreSQL) atau InfluxDB.
    *   *Alasan:* Optimal untuk menyimpan jutaan baris data OHLCV per menit/hari.
*   **Caching & Queue:** Redis.
    *   *Alasan:* Caching harga real-time, session management, dan message broker untuk alert system.

### Infrastructure
*   **Deployment:** Docker containers di-orchestrate menggunakan Kubernetes (K8s) atau AWS ECS / GCP Cloud Run untuk kemudahan autoscaling.
*   **CI/CD:** GitHub Actions.
*   **Monitoring:** Prometheus + Grafana, Sentry untuk error tracking backend/frontend.

---

## 3. Database Design (ERD & Schema)

Kita menggunakan PostgreSQL sebagai basis. Berikut adalah schema inti.

### Entity Relationship Diagram (Text)
```text
USERS (1) ------ (<) WATCHLISTS
  |
  +--- (1) ------ (<) PORTFOLIOS (1) ----- (<) TRANSACTIONS
  |
  +--- (1) ------ (<) ALERTS

STOCKS (1) ----- (<) HISTORICAL_DATA
  |
  +--- (1) ----- (<) PREDICTIONS
  |
  +--- (1) ----- (<) NEWS_SENTIMENTS
  |
  +--- (1) ----- (<) WATCHLIST_ITEMS (>) ----- (1) WATCHLISTS
```

### Table Schemas

**1. `users`**
*   `id` (UUID, PK)
*   `email` (VARCHAR, Unique)
*   `password_hash` (VARCHAR)
*   `full_name` (VARCHAR)
*   `tier` (ENUM: 'free', 'premium')
*   `created_at` (TIMESTAMP)

**2. `stocks`**
*   `ticker` (VARCHAR, PK) - cth: "AAPL"
*   `company_name` (VARCHAR)
*   `sector` (VARCHAR)
*   `market_cap` (BIGINT)
*   `is_active` (BOOLEAN)

**3. `historical_data` (Hypertable di TimescaleDB)**
*   `time` (TIMESTAMP, PK)
*   `ticker` (VARCHAR, FK -> stocks.ticker, PK)
*   `open` (DECIMAL)
*   `high` (DECIMAL)
*   `low` (DECIMAL)
*   `close` (DECIMAL)
*   `volume` (BIGINT)

**4. `predictions`**
*   `id` (UUID, PK)
*   `ticker` (VARCHAR, FK -> stocks.ticker)
*   `target_date` (DATE)
*   `predicted_close` (DECIMAL)
*   `lower_bound` (DECIMAL)
*   `upper_bound` (DECIMAL)
*   `confidence_score` (DECIMAL)
*   `trend` (ENUM: 'bullish', 'bearish', 'neutral')
*   `model_version` (VARCHAR)
*   `created_at` (TIMESTAMP)

**5. `watchlists` & `watchlist_items`**
*   `watchlists`: `id` (UUID, PK), `user_id` (FK), `name` (VARCHAR)
*   `watchlist_items`: `watchlist_id` (FK), `ticker` (FK), `added_at` (TIMESTAMP)

**6. `alerts`**
*   `id` (UUID, PK)
*   `user_id` (FK)
*   `ticker` (FK)
*   `condition` (ENUM: 'above', 'below')
*   `target_price` (DECIMAL)
*   `is_active` (BOOLEAN)

**7. `news_sentiments`**
*   `id` (UUID, PK)
*   `ticker` (FK)
*   `news_url` (VARCHAR)
*   `headline` (TEXT)
*   `sentiment_score` (DECIMAL -1.0 to 1.0)
*   `published_at` (TIMESTAMP)
