# Product Requirement Document (PRD) - Futra AI Stock Prediction

## 1. Product Vision
**Visi Produk:** Mendemokratisasi analisis kuantitatif dan prediksi saham berbasis Machine Learning untuk semua kalangan investor ritel, memberikan mereka alat institusional dalam antarmuka yang modern, cepat, dan mudah dipahami.
**Masalah yang Diselesaikan:** Asimetri informasi antara institusi dan ritel, pengambilan keputusan berbasis FOMO, dan kurangnya akses ke alat prediksi berbasis data yang objektif.
**Value Proposition:** "Data-Driven Investing Made Simple." Platform all-in-one yang menggabungkan real-time market data, technical analysis tingkat lanjut, dan AI prediction dalam satu dashboard intuitif.
**Target Market:** Investor ritel Milenial dan Gen Z, swing trader, dan tech-savvy investor di pasar saham global (US Market) dan lokal (IDX).
**Competitive Advantage:** Hybrid ML Engine (XGBoost + LSTM) yang transparan (menampilkan confidence score), UI/UX sekelas platform modern (seperti Robinhood/TradingView), dan fitur sentiment analysis terintegrasi.
**Goal Jangka Pendek (6 Bulan):** Meluncurkan MVP, mencapai 10,000 MAU, dan membuktikan akurasi model prediktif (Directional Accuracy > 60%).
**Goal Jangka Panjang (2 Tahun):** Ekspansi ke multi-market (Crypto, Forex), meluncurkan fitur auto-trading API, dan mencapai 100,000 Premium Subscribers.

## 2. Problem Statement
Investor ritel sering kali menghadapi tantangan berikut:
1. **Sulit Membaca Market:** Kurangnya pemahaman mendalam tentang price action dan market structure.
2. **Overload Informasi:** Terlalu banyak berita dan opini di forum (Reddit, StockTwits) yang membingungkan dan bias.
3. **Kurang Tools Analisis:** Tools institusional (seperti Bloomberg Terminal) sangat mahal.
4. **Kesulitan Membaca Trend:** Sering terjebak di *false breakout* atau membeli di pucuk karena keputusan impulsif tanpa backtesting.

## 3. Success Metrics / KPI
* **Acquisition:** Cost per Acquisition (CPA), Sign-up rate.
* **Engagement:** Daily Active Users (DAU) / Monthly Active Users (MAU) ratio (Target: >20%), Average Session Time (Target: >15 menit).
* **Retention:** Day-1, Day-7, Day-30 Retention Rate.
* **AI Performance:** Directional Accuracy Score, Mean Absolute Percentage Error (MAPE) dari harga prediksi vs aktual.
* **Monetization:** Conversion rate dari Free ke Premium user (Target: 3-5%), Monthly Recurring Revenue (MRR).

---

# User Persona

### 1. Beginner Investor (Budi - The FOMO Buyer)
* **Demografi:** 20-30 tahun, karyawan swasta, modal kecil-menengah.
* **Kebutuhan:** Rekomendasi saham yang mudah dipahami, rangkuman berita tanpa jargon rumit.
* **Pain Point:** Sering rugi karena ikut-ikutan grup Telegram, tidak tahu kapan harus *cut loss* atau *take profit*.
* **Tujuan:** Mendapatkan untung konsisten sedikit demi sedikit dan belajar dasar investasi yang benar.

### 2. Intermediate Trader (Sarah - The Swing Trader)
* **Demografi:** 25-35 tahun, profesional, memiliki waktu luang di malam hari untuk analisa.
* **Strategi Trading:** Swing trading (tahan barang 2 hari - 2 minggu) berbasis teknikal dan narasi makro.
* **Kebutuhan:** Screener yang cepat, alert harga, indikator teknikal (MACD, RSI), dan prediksi trend jangka pendek.
* **Pain Point:** Sering kelewatan momentum karena tidak bisa memantau layar 24/7.
* **Tujuan:** Otomatisasi screening dan mendapatkan konfirmasi dari model AI sebelum mengeksekusi trade.

### 3. Advanced User / Quant (Alex - The Data Geek)
* **Demografi:** 30-45 tahun, engineer/finance background, modal besar.
* **Strategi Trading:** Algorithmic, statistical arbitrage, data-driven.
* **Kebutuhan:** Raw data export, custom indicators, API access, backtesting module, detailed ML confidence intervals.
* **Pain Point:** Keterbatasan modifikasi indikator di platform biasa, butuh data historis resolusi tinggi.
* **Tujuan:** Menemukan *alpha* di market melalui integrasi data platform dengan model pribadinya.

---

# Feature List (MVP & Phase 2)

## MVP Features (Phase 1)

### 1. Authentication
* Email/Password Register & Login.
* Forgot Password (OTP/Link).
* OAuth (Google & Apple Sign-In).

### 2. Dashboard
* Portfolio Overview (Mock/Manual entry untuk MVP).
* Market Summary (S&P 500, NASDAQ, IHSG).
* Trending/Top Gainer/Top Loser Stocks.
* Quick Watchlist.

### 3. Stock Search & Screener Basic
* Real-time search by Ticker atau Nama Perusahaan.
* Profil perusahaan singkat (Sector, Industry, Market Cap, CEO).

### 4. Stock Detail Page
* Key Metrics: Current Price, 24h Volume, Market Cap, P/E Ratio, EPS, Dividend Yield.
* Historical Data table & export.

### 5. Interactive Chart
* TradingView Lightweight Charts integration.
* Candlestick, Line, Bar chart.
* Timeframes: 1D, 1W, 1M, 3M, 1Y, 5Y, All.
* Zoom & Pan.

### 6. AI Prediction Engine (Core Value)
* **Time Horizon:** Prediksi Harga Penutupan untuk H+1 (Next Day) dan H+7 (Next Week).
* **Output:** Predicted Price Range (High/Low bounds), Trend Probability (Bullish/Bearish/Neutral), Confidence Score (%).

### 7. Technical Indicators
* Overlays: SMA, EMA, Bollinger Bands.
* Oscillators: RSI, MACD, Volume.

### 8. News & Sentiment Analysis
* Agregasi berita terbaru per ticker.
* NLP Sentiment Score: Bullish (Hijau), Bearish (Merah), Neutral (Abu-abu).
* Overall Daily Sentiment Impact.

### 9. Watchlist & Alerts
* Create multiple watchlists.
* Add/Remove tickers.
* Price Alert (Push Notification/Email jika menyentuh harga tertentu).

---

## Advanced Features (Phase 2)
* **Paper Trading:** Simulasi trading real-time dengan uang virtual.
* **AI Chatbot (Fin-Assistant):** LLM berbasis RAG untuk menjawab pertanyaan seperti "Mengapa AAPL turun hari ini?".
* **Portfolio Analytics & Risk Scoring:** Menghitung Sharpe ratio, Max Drawdown dari portofolio user.
* **Strategy Backtesting:** Menguji strategi teknikal di masa lalu.
* **Multi-Market Support:** Menambahkan Crypto dan Forex.
* **Social Trading:** Membagikan chart, prediksi, dan setup ke komunitas internal.