---
title: "Soft Delete vs Hard Delete"
description: "Panduan ringkas mengenai Soft Delete vs Hard Delete dalam domain Basis Data Relasional & SQL."
order: 13
tags:
  - dandelion
  - database
  - klaster-07
---

# Soft Delete vs Hard Delete

**Soft Delete vs Hard Delete** merupakan salah satu komponen penting dalam **Basis Data Relasional & SQL**. Pemodelan skema relasional, normalisasi, indexing, transaksi ACID, serta optimasi kueri PostgreSQL/MySQL.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Soft Delete vs Hard Delete** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Zero-Downtime Schema Change** dan menjadi fondasi sebelum melangkah ke **Timestamp & Timezone UTC**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Soft Delete vs Hard Delete** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Basis Data Relasional & SQL**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Hindari masalah N+1 dengan join atau batching.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Timestamp & Timezone UTC](./node-13.md)
