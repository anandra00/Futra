# REST API Documentation

Aplikasi Futra menggunakan RESTful API dengan response format JSON standar.
Base URL (Production): `https://api.futra-app.com/v1`

## Standard Response Format
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful",
  "meta": { ... } // Optional (pagination, dll)
}
```

---

## 1. Authentication (NestJS Core)

### `POST /auth/register`
*   **Description:** Mendaftarkan user baru.
*   **Body:** `{ "email": "user@mail.com", "password": "...", "full_name": "Budi" }`
*   **Response (201):** `{ "token": "jwt_string", "user": { ... } }`

### `POST /auth/login`
*   **Description:** Login dan mendapatkan JWT.
*   **Body:** `{ "email": "user@mail.com", "password": "..." }`
*   **Response (200):** `{ "token": "jwt_string", "tier": "free" }`

---

## 2. Stocks Data (NestJS Core)

### `GET /stocks/search`
*   **Description:** Mencari saham berdasarkan ticker/nama.
*   **Query:** `?q=Apple`
*   **Response (200):** Array of matched stocks.

### `GET /stocks/{ticker}`
*   **Description:** Mengambil profil perusahaan dan metrik fundamental.
*   **Response (200):**
    ```json
    {
      "ticker": "AAPL",
      "company_name": "Apple Inc.",
      "current_price": 175.50,
      "market_cap": 2800000000000,
      "pe_ratio": 28.5
    }
    ```

### `GET /stocks/{ticker}/history`
*   **Description:** Mengambil data OHLCV untuk chart.
*   **Query:** `?range=1M&interval=1D`
*   **Response (200):** Array objek `[ { "time": 1690000000, "open": 170, "high": 172... } ]`

---

## 3. AI Predictions (FastAPI Service)

### `GET /predictions/{ticker}/latest`
*   **Description:** Mengambil hasil prediksi AI terbaru untuk saham tertentu.
*   **Auth Requirement:** Bearer Token (Rate limited for Free tier).
*   **Response (200):**
    ```json
    {
      "ticker": "AAPL",
      "target_date": "2026-06-01",
      "trend": "bullish",
      "predicted_close": 178.20,
      "confidence_score": 85.5,
      "range": {
        "lower_bound": 174.00,
        "upper_bound": 181.50
      },
      "key_drivers": ["Positive MACD Crossover", "High Sentiment Score"]
    }
    ```

---

## 4. Watchlist (NestJS Core)

### `GET /watchlists`
*   **Auth:** Required
*   **Response (200):** Daftar watchlist user beserta current price tiap item.

### `POST /watchlists/{id}/items`
*   **Auth:** Required
*   **Body:** `{ "ticker": "TSLA" }`
*   **Response (201):** Item ditambahkan.

---

## 5. Alerts (NestJS Core)

### `POST /alerts`
*   **Auth:** Required
*   **Body:**
    ```json
    {
      "ticker": "NVDA",
      "condition": "above",
      "target_price": 500.00
    }
    ```
*   **Response (201):** Alert dibuat.

---

## Error Handling
Semua error akan mengembalikan status code standar (400, 401, 403, 404, 500) dengan struktur:
```json
{
  "success": false,
  "error_code": "INVALID_CREDENTIALS",
  "message": "Email or password is incorrect."
}
```