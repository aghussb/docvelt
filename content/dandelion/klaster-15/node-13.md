---
title: "Scheduled & Delayed Jobs"
description: "Panduan ringkas mengenai Scheduled & Delayed Jobs dalam domain Event-Driven & Messaging."
order: 14
tags:
  - dandelion
  - messaging
  - klaster-15
---

# Scheduled & Delayed Jobs

**Scheduled & Delayed Jobs** merupakan salah satu komponen penting dalam **Event-Driven & Messaging**. Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Scheduled & Delayed Jobs** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Fan-Out Notification Flow** dan menjadi fondasi sebelum melangkah ke **Cron Job Idempotent**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Scheduled & Delayed Jobs** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Event-Driven & Messaging**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Rancang consumer agar bersifat idempotent.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-15/index|Event-Driven & Messaging]]
- Tetangga: [Cron Job Idempotent](./node-14.md)
- Silang klaster: [[dandelion/klaster-16/node-20|Pagination Hasil Pencarian (klaster-16)]]
