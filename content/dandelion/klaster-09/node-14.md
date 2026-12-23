---
title: "Secret Management & Rotasi"
description: "Panduan ringkas mengenai Secret Management & Rotasi dalam domain Autentikasi, Otorisasi & Keamanan."
order: 15
tags:
  - dandelion
  - security
  - klaster-09
---

# Secret Management & Rotasi

**Secret Management & Rotasi** merupakan salah satu komponen penting dalam **Autentikasi, Otorisasi & Keamanan**. Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Secret Management & Rotasi** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Validasi Upload File & MIME** dan menjadi fondasi sebelum melangkah ke **Multi-Factor Auth (MFA/TOTP)**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Secret Management & Rotasi** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Autentikasi, Otorisasi & Keamanan**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Simpan secret hanya di environment privat sisi server.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Multi-Factor Auth (MFA/TOTP)](./node-15.md)
