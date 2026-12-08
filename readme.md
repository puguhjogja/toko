# 🏪 Toko Kelontong Berkah

> Aplikasi toko kelontong modern dengan **frontend statis (GitHub Pages)** + **backend Supabase**.
> Checkout via **WhatsApp**, cetak nota **thermal 58mm**, sistem **member lengkap**, **POS**, **analitik**, dan **share produk ke media sosial**.

![Status](https://img.shields.io/badge/status-production--ready-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Supabase](https://img.shields.io/badge/backend-Supabase-3ecf8e)
![Frontend](https://img.shields.io/badge/frontend-GitHub%20Pages-181717)

---

## 📑 Daftar Isi

- [Fitur](#-fitur)
- [Struktur Proyek](#-struktur-proyek)
- [Prasyarat](#-prasyarat)
- [Pemasangan Cepat (Quick Start)](#-pemasangan-cepat-quick-start)
- [Setup Supabase](#-setup-supabase)
- [Deploy Edge Functions](#-deploy-edge-functions)
- [Konfigurasi Frontend](#-konfigurasi-frontend)
- [Deploy ke GitHub Pages](#-deploy-ke-github-pages)
- [Cara Menggunakan Aplikasi](#-cara-menggunakan-aplikasi)
- [Sistem Member & Loyalitas](#-sistem-member--loyalitas)
- [Cetak Nota Thermal 58mm](#-cetak-nota-thermal-58mm)
- [Konfigurasi Lanjutan](#-konfigurasi-lanjutan)
- [Troubleshooting](#-troubleshooting)
- [Keamanan](#-keamanan)
- [Lisensi](#-lisensi)

---

## ✨ Fitur

### 🛍️ Katalog & Belanja
- Katalog produk dinamis dari Supabase (gambar, harga, kategori)
- Upload foto produk manual dari panel admin (JPG/PNG/WEBP, maks 5MB)
- Pencarian real-time + filter kategori
- Tombol reset pencarian & refresh produk modern (animasi halus)
- Keranjang persisten (`localStorage`)
- Qty stepper di setiap produk

### 📱 Checkout & Nota
- Form checkout lengkap (nama, HP, alamat, metode, pembayaran, catatan)
- **Kirim ke WhatsApp** otomatis dengan format pesan rapi
- **Cetak nota thermal 58mm** (`@page size: 58mm auto`)
- Nomor pesanan otomatis: `INVYYYYMMDD-XXXXX`
- Reprint nota dari modal sukses

### 👥 Sistem Member (Lengkap)
- **Registrasi** dengan PIN 4-6 digit + consent data (UU PDP)
- **Kartu digital** dengan tier (Silver / Gold / Platinum)
- **Poin otomatis** (Rp1.000 = 1 poin, dapat ditukar voucher)
- **Digital stamp** (8× transaksi → gratis 1 produk)
- **Voucher** (tukar poin, ulang tahun otomatis, manual admin)
- **Diskon tier** otomatis saat checkout (2% / 5% / 10%)
- **Referral** dengan bonus poin
- **Deep link** referral: `?ref=MBR00001`

### 💰 POS (Point of Sale)
- Catat transaksi offline dari panel admin
- Input HP member + total belanja
- Poin, stamp, tier, dan voucher dihitung otomatis
- Riwayat transaksi tersimpan di DB

### 📊 Analitik & Laporan
- Total member & breakdown tier
- Segmentasi pelanggan (New / Loyal / Active / At-Risk / Dormant)
- Revenue 30 hari (total & member)
- Redemption rate voucher
- Top 10 produk favorit member

### 📤 Share Produk & Promo
- Tombol 📤 di setiap produk → share ke WhatsApp/FB/X/Telegram
- Tombol 📢 di header → share toko
- Native Share (Web Share API) untuk HP
- Copy link (dengan fallback)
- **Deep link**: `?produk=123` dan `?promo=1`

### 🎨 UI/UX
- Tema **glassmorphism biru muda** (backdrop blur + gradient)
- Responsif (mobile-first)
- Animasi halus (hover, transition, loading spinner)
- Aksesibilitas (focus ring, aria-label)
- PWA-ready (`manifest.json`)

---

## 🗂️ Struktur Proyek
