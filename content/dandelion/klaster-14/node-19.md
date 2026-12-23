---
title: "Strangler Fig Migration"
description: "Panduan ringkas mengenai Strangler Fig Migration dalam domain Pola Arsitektur Perangkat Lunak."
order: 20
tags:
  - dandelion
  - architecture
  - klaster-14
---

# Strangler Fig Migration

**Strangler Fig Migration** merupakan salah satu komponen penting dalam **Pola Arsitektur Perangkat Lunak**. Prinsip modular monolith, hexagonal architecture, boundary antar domain, serta pencatatan keputusan arsitektur (ADR).

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Strangler Fig Migration** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Feature Flag Architecture** dan menjadi fondasi sebelum melangkah ke **Backwards Compatibility**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Strangler Fig Migration** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Pola Arsitektur Perangkat Lunak**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Mulai dari modular monolith sebelum memecah menjadi microservices.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-14/index|Pola Arsitektur Perangkat Lunak]]
- Tetangga: [Backwards Compatibility](./node-20.md)
