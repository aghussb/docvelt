---
title: "Dead-Letter Queue (DLQ)"
description: "Panduan ringkas mengenai Dead-Letter Queue (DLQ) dalam domain Event-Driven & Messaging."
order: 6
tags:
  - dandelion
  - messaging
  - klaster-15
---

# Dead-Letter Queue (DLQ)

**Dead-Letter Queue (DLQ)** merupakan salah satu komponen penting dalam **Event-Driven & Messaging**. Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Dead-Letter Queue (DLQ)** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Retry Exponential Backoff** dan menjadi fondasi sebelum melangkah ke **Transactional Outbox Pattern**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Dead-Letter Queue (DLQ)** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Event-Driven & Messaging**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Selalu siapkan dead-letter queue untuk pesan gagal permanen.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-15/index|Event-Driven & Messaging]]
- Tetangga: [Transactional Outbox Pattern](./node-06.md)
- Silang klaster: [[dandelion/klaster-16/node-12|Sinonim & Typo Tolerance (klaster-16)]]
