---
title: "Basis Data Relasional & SQL"
description: "Pemodelan skema relasional, normalisasi, indexing, transaksi ACID, serta optimasi kueri PostgreSQL/MySQL."
order: 1
tags:
  - dandelion
  - klaster-07
  - database
---

# Basis Data Relasional & SQL

Pemodelan skema relasional, normalisasi, indexing, transaksi ACID, serta optimasi kueri PostgreSQL/MySQL.

Basis data relasional menjadi tulang punggung integritas data bisnis melalui relasi yang tegas dan jaminan transaksi ACID.

## Prinsip Utama

- Desain constraint langsung di level database
- Tambahkan indeks berdasarkan pola kueri nyata
- Hindari masalah N+1 dengan join atau batching

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-08/index|Basis Data NoSQL & Cache]]
- Jembatan seberang: [Analitik Produk & Telemetri](../klaster-19/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Normalisasi 1NF–3NF](./node-01.md) | Bagian inti dari Basis Data Relasional & SQL |
| 02 | [Primary Key UUID vs Serial](./node-02.md) | Bagian inti dari Basis Data Relasional & SQL |
| 03 | [Foreign Key & Cascade Rule](./node-03.md) | Bagian inti dari Basis Data Relasional & SQL |
| 04 | [Indeks B-Tree & Komposit](./node-04.md) | Bagian inti dari Basis Data Relasional & SQL |
| 05 | [Indeks Partial & Unique](./node-05.md) | Bagian inti dari Basis Data Relasional & SQL |
| 06 | [Query Execution Plan (EXPLAIN)](./node-06.md) | Bagian inti dari Basis Data Relasional & SQL |
| 07 | [Menghindari Masalah N+1](./node-07.md) | Bagian inti dari Basis Data Relasional & SQL |
| 08 | [Transaksi ACID & Isolation](./node-08.md) | Bagian inti dari Basis Data Relasional & SQL |
| 09 | [Optimistic vs Pessimistic Lock](./node-09.md) | Bagian inti dari Basis Data Relasional & SQL |
| 10 | [Database Migration Terkendali](./node-10.md) | Bagian inti dari Basis Data Relasional & SQL |
| 11 | [Zero-Downtime Schema Change](./node-11.md) | Bagian inti dari Basis Data Relasional & SQL |
| 12 | [Soft Delete vs Hard Delete](./node-12.md) | Bagian inti dari Basis Data Relasional & SQL |
| 13 | [Timestamp & Timezone UTC](./node-13.md) | Bagian inti dari Basis Data Relasional & SQL |
| 14 | [Full-Text Search PostgreSQL](./node-14.md) | Bagian inti dari Basis Data Relasional & SQL |
| 15 | [JSONB Column & GIN Index](./node-15.md) | Bagian inti dari Basis Data Relasional & SQL |
| 16 | [Connection Pooling (PgBouncer)](./node-16.md) | Bagian inti dari Basis Data Relasional & SQL |
| 17 | [Read Replica & Splitting](./node-17.md) | Bagian inti dari Basis Data Relasional & SQL |
| 18 | [Partitioning Tabel Besar](./node-18.md) | Bagian inti dari Basis Data Relasional & SQL |
| 19 | [Vacuum & Statistik Tabel](./node-19.md) | Bagian inti dari Basis Data Relasional & SQL |
| 20 | [Backup & Point-in-Time Recovery](./node-20.md) | Bagian inti dari Basis Data Relasional & SQL |
| 21 | [Seeding Data Pengembangan](./node-21.md) | Bagian inti dari Basis Data Relasional & SQL |
| 22 | [Constraint Check & Domain](./node-22.md) | Bagian inti dari Basis Data Relasional & SQL |
| 23 | [Audit Trail Perubahan Data](./node-23.md) | Bagian inti dari Basis Data Relasional & SQL |

## Tautan Node Langsung

- [[dandelion/klaster-07/node-01|Normalisasi 1NF–3NF (klaster-07)]]
- [Primary Key UUID vs Serial](./node-02.md)
- [[dandelion/klaster-07/node-03|Foreign Key & Cascade Rule (klaster-07)]]
- [Indeks B-Tree & Komposit](./node-04.md)
- [[dandelion/klaster-07/node-05|Indeks Partial & Unique (klaster-07)]]
- [Query Execution Plan (EXPLAIN)](./node-06.md)
- [[dandelion/klaster-07/node-07|Menghindari Masalah N+1 (klaster-07)]]
- [Transaksi ACID & Isolation](./node-08.md)
- [[dandelion/klaster-07/node-09|Optimistic vs Pessimistic Lock (klaster-07)]]
- [Database Migration Terkendali](./node-10.md)
- [[dandelion/klaster-07/node-11|Zero-Downtime Schema Change (klaster-07)]]
- [Soft Delete vs Hard Delete](./node-12.md)
- [[dandelion/klaster-07/node-13|Timestamp & Timezone UTC (klaster-07)]]
- [Full-Text Search PostgreSQL](./node-14.md)
- [[dandelion/klaster-07/node-15|JSONB Column & GIN Index (klaster-07)]]
- [Connection Pooling (PgBouncer)](./node-16.md)
- [[dandelion/klaster-07/node-17|Read Replica & Splitting (klaster-07)]]
- [Partitioning Tabel Besar](./node-18.md)
- [[dandelion/klaster-07/node-19|Vacuum & Statistik Tabel (klaster-07)]]
- [Backup & Point-in-Time Recovery](./node-20.md)
- [[dandelion/klaster-07/node-21|Seeding Data Pengembangan (klaster-07)]]
- [Constraint Check & Domain](./node-22.md)
- [[dandelion/klaster-07/node-23|Audit Trail Perubahan Data (klaster-07)]]
