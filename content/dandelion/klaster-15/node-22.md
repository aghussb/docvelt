---
title: "Event Naming Convention"
description: "Panduan ringkas mengenai Event Naming Convention dalam domain Event-Driven & Messaging."
order: 23
tags:
  - dandelion
  - messaging
  - klaster-15
---

# Event Naming Convention

**Event Naming Convention** merupakan salah satu komponen penting dalam **Event-Driven & Messaging**. Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Event Naming Convention** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Graceful Consumer Drain** dan menjadi fondasi sebelum melangkah ke **Audit Event Log**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Event Naming Convention** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Event-Driven & Messaging**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Rancang consumer agar bersifat idempotent.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Audit Event Log](./node-23.md)
