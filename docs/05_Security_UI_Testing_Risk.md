# Security, UI/UX, Testing, & Risk Management

## 1. Security & Compliance

Sistem finansial membutuhkan standar keamanan tertinggi.

### Authentication & Authorization
*   Gunakan **JWT (JSON Web Tokens)** dengan *short expiration* (misal: 15 menit) dan *Refresh Tokens* (HttpOnly secure cookies) untuk mencegah token theft via XSS.
*   Implementasi **RBAC (Role-Based Access Control)** untuk memisahkan Free User, Premium User, dan Admin.

### API & Infrastructure Security
*   **Rate Limiting (Redis):** Batasi request per IP/User untuk mencegah DoS dan brute-force.
*   **API Abuse Prevention:** API key dari third-party (Polygon, OpenAI) harus dikelola menggunakan **AWS Secrets Manager / HashiCorp Vault**, JANGAN PERNAH di-hardcode.
*   **OWASP Top 10 Mitigation:**
    *   *SQL Injection:* Gunakan ORM (Prisma/TypeORM/SQLAlchemy) dengan parameterized queries.
    *   *XSS & CSRF:* Sanitasi input menggunakan library (DOMPurify di frontend), dan aktifkan CSRF tokens untuk request state-changing.

### Compliance & Legal
*   **Disclaimer Penting:** Aplikasi harus menampilkan disclaimer mencolok: *"Informasi dan prediksi di platform ini bersifat edukatif dan bukan saran keuangan (Not Financial Advice). Perdagangan saham berisiko tinggi."*
*   **Data Protection:** Mengikuti prinsip GDPR/CCPA. Password di-hash menggunakan **Argon2** atau **Bcrypt**.

---

## 2. UI/UX Design System

### Visual Identity
*   **Theme:** **Dark Mode by default**. Trader terbiasa dengan layar gelap (mengurangi eye strain). Light mode tersedia sebagai opsi.
*   **Colors:**
    *   Background: `#121212` (Deep Charcoal)
    *   Surface: `#1E1E1E`
    *   Primary Accent: `#2962FF` (Electric Blue - Profesional, Trust)
    *   Bullish/Up: `#00C853` (Vibrant Green)
    *   Bearish/Down: `#FF3D00` (Vibrant Red)
*   **Typography:** Inter (untuk UI/Dashboard) dan JetBrains Mono (untuk angka harga/tabular data agar lurus sejajar).

### UX Flow (Core Journey)
1.  **Landing Page:** Value prop kuat, showcase mock-up dashboard, CTA "Start for Free".
2.  **Dashboard:** Setelah login, langsung disuguhkan watchlist pengguna dan ringkasan kondisi market hari ini.
3.  **Stock Detail:** Pengguna klik ticker -> Muncul chart interaktif besar di kiri. Di kanan panel "AI Prediction" dengan gauge indicator (Bullish/Bearish). Di bawah chart ada tab (Historical, News, Fundamentals).

---

## 3. Testing Plan

Strategi komprehensif untuk mencegah bug masuk ke produksi:

1.  **Unit Testing:**
    *   *Backend:* Jest (NestJS) dan PyTest (FastAPI) untuk menguji kalkulasi teknikal indikator, logic bisnis, dan data formatting. Target coverage: >80%.
2.  **Integration Testing:**
    *   Menguji koneksi antara API dengan Database dan Redis.
3.  **API / E2E Testing:**
    *   *Cypress / Playwright* untuk mensimulasikan user login, mencari saham, dan melihat prediksi di frontend.
4.  **Load Testing:**
    *   Menggunakan **k6** untuk mensimulasikan 5,000 concurrent users (CCU) mengakses endpoint harga secara bersamaan untuk memastikan Redis cache berfungsi.
5.  **Security Testing:**
    *   Gunakan **SonarQube** (SAST) pada pipeline CI/CD untuk mendeteksi *code vulnerabilities*.
    *   Penetration testing reguler sebelum rilis major.

---

## 4. Risk Analysis & Mitigation

| Jenis Risiko | Deskripsi | Rencana Mitigasi |
| :--- | :--- | :--- |
| **Technical Risk** | 3rd Party API provider mati (misal Polygon down). | Implementasi fallback API provider (Alpha Vantage) dan cache data terakhir di database lokal. |
| **Prediction Error** | AI memprediksi bullish secara percaya diri, tapi pasar crash karena *black swan event*. | Batasi confidence score maksimum (tidak pernah 100%). Selalu tampilkan model *historical accuracy rate* dan *Disclaimer*. |
| **Financial Risk** | Biaya cloud / API membengkak karena scraping/request terlalu banyak. | Caching layer ketat di Redis. Batasi query mahal hanya untuk Premium user. |
| **Legal Risk** | User menuntut aplikasi karena merugi mengikuti prediksi. | T&C (Terms & Conditions) mengikat saat sign-up. Penolakan tanggung jawab hukum (Indemnification clause). |