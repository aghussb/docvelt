---
title: "Attribute-Based Access (ABAC)"
description: "Panduan ringkas mengenai Attribute-Based Access (ABAC) dalam domain Autentikasi, Otorisasi & Keamanan."
order: 6
tags:
  - dandelion
  - security
  - klaster-09
---

# Attribute-Based Access (ABAC)

**Attribute-Based Access (ABAC)** merupakan salah satu komponen penting dalam **Autentikasi, Otorisasi & Keamanan**. Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Attribute-Based Access (ABAC)** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Role-Based Access Control (RBAC)** dan menjadi fondasi sebelum melangkah ke **Proteksi CSRF & SameSite**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Attribute-Based Access (ABAC)** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Autentikasi, Otorisasi & Keamanan**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Simpan secret hanya di environment privat sisi server.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-09/index|Autentikasi, Otorisasi & Keamanan]]
- Tetangga: [Proteksi CSRF & SameSite](./node-06.md)
- Silang klaster: [[dandelion/klaster-10/node-12|Blue-Green Deployment (klaster-10)]]
