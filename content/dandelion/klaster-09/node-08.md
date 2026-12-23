---
title: "Parameterized Query (Anti-SQLi)"
description: "Panduan ringkas mengenai Parameterized Query (Anti-SQLi) dalam domain Autentikasi, Otorisasi & Keamanan."
order: 9
tags:
  - dandelion
  - security
  - klaster-09
---

# Parameterized Query (Anti-SQLi)

**Parameterized Query (Anti-SQLi)** merupakan salah satu komponen penting dalam **Autentikasi, Otorisasi & Keamanan**. Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Parameterized Query (Anti-SQLi)** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Pencegahan XSS & Sanitasi** dan menjadi fondasi sebelum melangkah ke **Content Security Policy (CSP)**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Parameterized Query (Anti-SQLi)** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Autentikasi, Otorisasi & Keamanan**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Simpan secret hanya di environment privat sisi server.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Content Security Policy (CSP)](./node-09.md)
