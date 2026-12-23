---
title: "Basis Data NoSQL & Cache"
description: "Pemanfaatan Redis, document store, strategi caching berlapis, TTL, dan pencegahan cache stampede."
order: 1
tags:
  - dandelion
  - klaster-08
  - nosql
---

# Basis Data NoSQL & Cache

Pemanfaatan Redis, document store, strategi caching berlapis, TTL, dan pencegahan cache stampede.

Caching dan penyimpanan NoSQL membantu memangkas latensi baca serta meringankan beban basis data utama pada traffic tinggi.

## Prinsip Utama

- Selalu tetapkan TTL yang masuk akal untuk setiap entri cache
- Rancang strategi invalidation sebelum mengaktifkan cache
- Pastikan sistem tetap berfungsi saat cache kosong (fallback)

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-09/index|Autentikasi, Otorisasi & Keamanan]]
- Jembatan seberang: [Kolaborasi Git & Code Review](../klaster-20/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Strategi Cache-Aside](./node-01.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 02 | [Write-Through & Write-Behind](./node-02.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 03 | [Penentuan TTL & Eviction](./node-03.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 04 | [Redis String, Hash & Set](./node-04.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 05 | [Redis Sorted Set Leaderboard](./node-05.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 06 | [Pencegahan Cache Stampede](./node-06.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 07 | [Invalidation Berbasis Tag](./node-07.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 08 | [Distributed Lock Sederhana](./node-08.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 09 | [Rate Limiter Berbasis Redis](./node-09.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 10 | [Session Store Terdistribusi](./node-10.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 11 | [Document Store Modeling](./node-11.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 12 | [Embedding vs Referencing](./node-12.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 13 | [Key-Value High Throughput](./node-13.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 14 | [Time-Series Data Retention](./node-14.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 15 | [Bloom Filter untuk Lookup](./node-15.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 16 | [Serialization JSON vs Binary](./node-16.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 17 | [Compression Payload Cache](./node-17.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 18 | [Warm-Up Cache Saat Deploy](./node-18.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 19 | [Monitoring Hit/Miss Ratio](./node-19.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 20 | [Hot Key Mitigation](./node-20.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 21 | [Namespace Key Terstruktur](./node-21.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 22 | [Failover & Sentinel Redis](./node-22.md) | Bagian inti dari Basis Data NoSQL & Cache |
| 23 | [Konsistensi Eventual](./node-23.md) | Bagian inti dari Basis Data NoSQL & Cache |

## Tautan Node Langsung

- [[dandelion/klaster-08/node-01|Strategi Cache-Aside (klaster-08)]]
- [Write-Through & Write-Behind](./node-02.md)
- [[dandelion/klaster-08/node-03|Penentuan TTL & Eviction (klaster-08)]]
- [Redis String, Hash & Set](./node-04.md)
- [[dandelion/klaster-08/node-05|Redis Sorted Set Leaderboard (klaster-08)]]
- [Pencegahan Cache Stampede](./node-06.md)
- [[dandelion/klaster-08/node-07|Invalidation Berbasis Tag (klaster-08)]]
- [Distributed Lock Sederhana](./node-08.md)
- [[dandelion/klaster-08/node-09|Rate Limiter Berbasis Redis (klaster-08)]]
- [Session Store Terdistribusi](./node-10.md)
- [[dandelion/klaster-08/node-11|Document Store Modeling (klaster-08)]]
- [Embedding vs Referencing](./node-12.md)
- [[dandelion/klaster-08/node-13|Key-Value High Throughput (klaster-08)]]
- [Time-Series Data Retention](./node-14.md)
- [[dandelion/klaster-08/node-15|Bloom Filter untuk Lookup (klaster-08)]]
- [Serialization JSON vs Binary](./node-16.md)
- [[dandelion/klaster-08/node-17|Compression Payload Cache (klaster-08)]]
- [Warm-Up Cache Saat Deploy](./node-18.md)
- [[dandelion/klaster-08/node-19|Monitoring Hit/Miss Ratio (klaster-08)]]
- [Hot Key Mitigation](./node-20.md)
- [[dandelion/klaster-08/node-21|Namespace Key Terstruktur (klaster-08)]]
- [Failover & Sentinel Redis](./node-22.md)
- [[dandelion/klaster-08/node-23|Konsistensi Eventual (klaster-08)]]
