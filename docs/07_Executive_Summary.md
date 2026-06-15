# Executive Summary

**Proyek:** Futra - AI Stock Prediction Platform

Dokumen master plan ini merangkum arsitektur, strategi produk, dan jalur teknis untuk membangun aplikasi Futra. Futra dirancang sebagai platform analitik generasi berikutnya untuk investor ritel, menjembatani kesenjangan antara perangkat institusional dan aksesibilitas publik melalui antarmuka yang modern dan bertenaga AI.

## Key Highlights

1.  **Product Vision:** Menjadi platform "Data-Driven Investing" utama yang mengintegrasikan data harga real-time, analisis fundamental/sentimen, dan prediksi Machine Learning yang transparan.
2.  **AI Engine:** Menggunakan pendekatan hybrid. Algoritma berbasis pohon keputusan (XGBoost) untuk klasifikasi terarah (Directional Accuracy) digabungkan dengan Deep Learning (LSTM) pada data deret waktu untuk menangkap siklus harga yang kompleks.
3.  **Arsitektur Scalable:**
    *   **Frontend:** Next.js (React) untuk SEO, kecepatan, dan responsivitas.
    *   **Backend:** Arsitektur microservices memisahkan Core Business API (NestJS/TypeScript) dengan AI Inference API (FastAPI/Python) untuk performa komputasi teroptimasi.
    *   **Database:** PostgreSQL (User/Bisnis) + TimescaleDB (Time-series Market Data) + Redis (Cache/Message Queue).
4.  **Keamanan & Kepatuhan:** Sistem dirancang dengan standar keamanan tinggi (JWT, enkripsi data, Rate Limiting) dan klausul hukum yang jelas untuk melindungi platform dari risiko finansial.
5.  **Monetisasi:** Model SaaS (Freemium) dengan tier "Pro" dan "Quant" untuk menjaring pengguna awam sekaligus memuaskan kebutuhan trader profesional.
6.  **Timeline:** Disusun dalam kerangka waktu 6 bulan dari inisiasi hingga peluncuran MVP (Minimum Viable Product).

Semua dokumen spesifikasi (PRD, Arsitektur Sistem, Desain Database, API Spec, Rencana Testing) telah didokumentasikan secara rinci di dalam repositori ini (folder `/docs`) dan siap diserahkan kepada tim engineering dan stakeholder untuk fase eksekusi (Development).