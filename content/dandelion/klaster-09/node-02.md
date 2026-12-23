---
title: "JWT & Rotasi Refresh Token"
description: "Panduan ringkas mengenai JWT & Rotasi Refresh Token dalam domain Autentikasi, Otorisasi & Keamanan."
order: 3
tags:
  - dandelion
  - security
  - klaster-09
---

# JWT & Rotasi Refresh Token

**JWT & Rotasi Refresh Token** merupakan salah satu komponen penting dalam **Autentikasi, Otorisasi & Keamanan**. Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **JWT & Rotasi Refresh Token** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Autentikasi Cookie HttpOnly** dan menjadi fondasi sebelum melangkah ke **Hashing Password (Argon2/bcrypt)**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **JWT & Rotasi Refresh Token** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Autentikasi, Otorisasi & Keamanan**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Simpan secret hanya di environment privat sisi server.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Hashing Password (Argon2/bcrypt)](./node-03.md)
