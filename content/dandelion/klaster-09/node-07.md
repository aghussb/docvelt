---
title: "Pencegahan XSS & Sanitasi"
description: "Panduan ringkas mengenai Pencegahan XSS & Sanitasi dalam domain Autentikasi, Otorisasi & Keamanan."
order: 8
tags:
  - dandelion
  - security
  - klaster-09
---

# Pencegahan XSS & Sanitasi

**Pencegahan XSS & Sanitasi** merupakan salah satu komponen penting dalam **Autentikasi, Otorisasi & Keamanan**. Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Pencegahan XSS & Sanitasi** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Proteksi CSRF & SameSite** dan menjadi fondasi sebelum melangkah ke **Parameterized Query (Anti-SQLi)**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Pencegahan XSS & Sanitasi** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Autentikasi, Otorisasi & Keamanan**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Jangan pernah mempercayai input dari klien tanpa validasi.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-09/index|Autentikasi, Otorisasi & Keamanan]]
- Tetangga: [Parameterized Query (Anti-SQLi)](./node-08.md)
