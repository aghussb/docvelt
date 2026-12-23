---
title: "Synchronous vs Asynchronous"
description: "Panduan ringkas mengenai Synchronous vs Asynchronous dalam domain Event-Driven & Messaging."
order: 2
tags:
  - dandelion
  - messaging
  - klaster-15
---

# Synchronous vs Asynchronous

**Synchronous vs Asynchronous** merupakan salah satu komponen penting dalam **Event-Driven & Messaging**. Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Synchronous vs Asynchronous** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Audit Event Log** dan menjadi fondasi sebelum melangkah ke **Message Queue vs Pub/Sub**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Synchronous vs Asynchronous** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Event-Driven & Messaging**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Rancang consumer agar bersifat idempotent.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-15/index|Event-Driven & Messaging]]
- Tetangga: [Message Queue vs Pub/Sub](./node-02.md)
- Silang klaster: [[dandelion/klaster-16/node-08|Filter Facet Berbasis Tag (klaster-16)]]
