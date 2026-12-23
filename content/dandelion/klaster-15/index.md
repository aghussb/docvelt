---
title: "Event-Driven & Messaging"
description: "Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue."
order: 1
tags:
  - dandelion
  - klaster-15
  - messaging
---

# Event-Driven & Messaging

Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue.

Arsitektur berbasis event memisahkan produser dan konsumer sehingga sistem lebih lentur saat menghadapi lonjakan beban.

## Prinsip Utama

- Rancang consumer agar bersifat idempotent
- Selalu siapkan dead-letter queue untuk pesan gagal permanen
- Gunakan skema event berversi untuk perubahan yang aman

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-16/index|Search Engine & Indexing]]
- Jembatan seberang: [State Management & Reaktivitas](../klaster-03/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Synchronous vs Asynchronous](./node-01.md) | Bagian inti dari Event-Driven & Messaging |
| 02 | [Message Queue vs Pub/Sub](./node-02.md) | Bagian inti dari Event-Driven & Messaging |
| 03 | [Idempotent Consumer](./node-03.md) | Bagian inti dari Event-Driven & Messaging |
| 04 | [Retry Exponential Backoff](./node-04.md) | Bagian inti dari Event-Driven & Messaging |
| 05 | [Dead-Letter Queue (DLQ)](./node-05.md) | Bagian inti dari Event-Driven & Messaging |
| 06 | [Transactional Outbox Pattern](./node-06.md) | Bagian inti dari Event-Driven & Messaging |
| 07 | [Event Schema Versioning](./node-07.md) | Bagian inti dari Event-Driven & Messaging |
| 08 | [Ordering & Partition Key](./node-08.md) | Bagian inti dari Event-Driven & Messaging |
| 09 | [At-Least-Once Delivery](./node-09.md) | Bagian inti dari Event-Driven & Messaging |
| 10 | [Backpressure Handling](./node-10.md) | Bagian inti dari Event-Driven & Messaging |
| 11 | [Batch Processing Consumer](./node-11.md) | Bagian inti dari Event-Driven & Messaging |
| 12 | [Fan-Out Notification Flow](./node-12.md) | Bagian inti dari Event-Driven & Messaging |
| 13 | [Scheduled & Delayed Jobs](./node-13.md) | Bagian inti dari Event-Driven & Messaging |
| 14 | [Cron Job Idempotent](./node-14.md) | Bagian inti dari Event-Driven & Messaging |
| 15 | [Webhook Delivery Reliability](./node-15.md) | Bagian inti dari Event-Driven & Messaging |
| 16 | [Signature Verification Webhook](./node-16.md) | Bagian inti dari Event-Driven & Messaging |
| 17 | [Event Sourcing Konsep Dasar](./node-17.md) | Bagian inti dari Event-Driven & Messaging |
| 18 | [Saga Pattern Kompensasi](./node-18.md) | Bagian inti dari Event-Driven & Messaging |
| 19 | [Monitoring Queue Depth](./node-19.md) | Bagian inti dari Event-Driven & Messaging |
| 20 | [Poison Pill Mitigation](./node-20.md) | Bagian inti dari Event-Driven & Messaging |
| 21 | [Graceful Consumer Drain](./node-21.md) | Bagian inti dari Event-Driven & Messaging |
| 22 | [Event Naming Convention](./node-22.md) | Bagian inti dari Event-Driven & Messaging |
| 23 | [Audit Event Log](./node-23.md) | Bagian inti dari Event-Driven & Messaging |

## Tautan Node Langsung

- [[dandelion/klaster-15/node-01|Synchronous vs Asynchronous (klaster-15)]]
- [Message Queue vs Pub/Sub](./node-02.md)
- [[dandelion/klaster-15/node-03|Idempotent Consumer (klaster-15)]]
- [Retry Exponential Backoff](./node-04.md)
- [[dandelion/klaster-15/node-05|Dead-Letter Queue (DLQ) (klaster-15)]]
- [Transactional Outbox Pattern](./node-06.md)
- [[dandelion/klaster-15/node-07|Event Schema Versioning (klaster-15)]]
- [Ordering & Partition Key](./node-08.md)
- [[dandelion/klaster-15/node-09|At-Least-Once Delivery (klaster-15)]]
- [Backpressure Handling](./node-10.md)
- [[dandelion/klaster-15/node-11|Batch Processing Consumer (klaster-15)]]
- [Fan-Out Notification Flow](./node-12.md)
- [[dandelion/klaster-15/node-13|Scheduled & Delayed Jobs (klaster-15)]]
- [Cron Job Idempotent](./node-14.md)
- [[dandelion/klaster-15/node-15|Webhook Delivery Reliability (klaster-15)]]
- [Signature Verification Webhook](./node-16.md)
- [[dandelion/klaster-15/node-17|Event Sourcing Konsep Dasar (klaster-15)]]
- [Saga Pattern Kompensasi](./node-18.md)
- [[dandelion/klaster-15/node-19|Monitoring Queue Depth (klaster-15)]]
- [Poison Pill Mitigation](./node-20.md)
- [[dandelion/klaster-15/node-21|Graceful Consumer Drain (klaster-15)]]
- [Event Naming Convention](./node-22.md)
- [[dandelion/klaster-15/node-23|Audit Event Log (klaster-15)]]
