---
title: "Principle of Least Privilege"
description: "Panduan ringkas mengenai Principle of Least Privilege dalam domain Autentikasi, Otorisasi & Keamanan."
order: 21
tags:
  - dandelion
  - security
  - klaster-09
---

# Principle of Least Privilege

**Principle of Least Privilege** merupakan salah satu komponen penting dalam **Autentikasi, Otorisasi & Keamanan**. Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Principle of Least Privilege** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Dependency Audit (npm audit)** dan menjadi fondasi sebelum melangkah ke **Logging Tanpa Data Sensitif**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Principle of Least Privilege** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Autentikasi, Otorisasi & Keamanan**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Simpan secret hanya di environment privat sisi server.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Logging Tanpa Data Sensitif](./node-21.md)
