---
title: "Message Queue vs Pub/Sub"
description: "Panduan ringkas mengenai Message Queue vs Pub/Sub dalam domain Event-Driven & Messaging."
order: 3
tags:
  - dandelion
  - messaging
  - klaster-15
---

# Message Queue vs Pub/Sub

**Message Queue vs Pub/Sub** merupakan salah satu komponen penting dalam **Event-Driven & Messaging**. Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Message Queue vs Pub/Sub** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Synchronous vs Asynchronous** dan menjadi fondasi sebelum melangkah ke **Idempotent Consumer**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Message Queue vs Pub/Sub** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Event-Driven & Messaging**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Selalu siapkan dead-letter queue untuk pesan gagal permanen.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Idempotent Consumer](./node-03.md)
