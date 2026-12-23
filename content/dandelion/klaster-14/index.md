---
title: "Pola Arsitektur Perangkat Lunak"
description: "Prinsip modular monolith, hexagonal architecture, boundary antar domain, serta pencatatan keputusan arsitektur (ADR)."
order: 1
tags:
  - dandelion
  - klaster-14
  - architecture
---

# Pola Arsitektur Perangkat Lunak

Prinsip modular monolith, hexagonal architecture, boundary antar domain, serta pencatatan keputusan arsitektur (ADR).

Arsitektur yang tepat menjaga biaya perubahan tetap rendah seiring bertambahnya fitur dan jumlah anggota tim.

## Prinsip Utama

- Mulai dari modular monolith sebelum memecah menjadi microservices
- Dokumentasikan trade-off teknis penting dalam ADR
- Minimalkan coupling antar modul dan maksimalkan kohesi

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-15/index|Event-Driven & Messaging]]
- Jembatan seberang: [Desain UI & Sistem Desain](../klaster-02/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Modular Monolith Pragmatis](./node-01.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 02 | [Boundary Antar Domain](./node-02.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 03 | [Hexagonal / Ports & Adapters](./node-03.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 04 | [Clean Architecture Lapis](./node-04.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 05 | [Dependency Inversion](./node-05.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 06 | [Architecture Decision Record](./node-06.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 07 | [Separation of Concerns](./node-07.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 08 | [Domain-Driven Design Dasar](./node-08.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 09 | [Bounded Context Mapping](./node-09.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 10 | [Adapter Pattern Eksternal](./node-10.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 11 | [Strategy Pattern Dinamis](./node-11.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 12 | [Factory & Builder Pattern](./node-12.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 13 | [Facade untuk Kompleksitas](./node-13.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 14 | [CQRS Ringan](./node-14.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 15 | [Anti-Corruption Layer](./node-15.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 16 | [Monorepo vs Polyrepo](./node-16.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 17 | [Shared Package Governance](./node-17.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 18 | [Feature Flag Architecture](./node-18.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 19 | [Strangler Fig Migration](./node-19.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 20 | [Backwards Compatibility](./node-20.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 21 | [Trade-Off Analysis Matrix](./node-21.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 22 | [Technical Debt Tracking](./node-22.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |
| 23 | [Evolutionary Architecture](./node-23.md) | Bagian inti dari Pola Arsitektur Perangkat Lunak |

## Tautan Node Langsung

- [[dandelion/klaster-14/node-01|Modular Monolith Pragmatis (klaster-14)]]
- [Boundary Antar Domain](./node-02.md)
- [[dandelion/klaster-14/node-03|Hexagonal / Ports & Adapters (klaster-14)]]
- [Clean Architecture Lapis](./node-04.md)
- [[dandelion/klaster-14/node-05|Dependency Inversion (klaster-14)]]
- [Architecture Decision Record](./node-06.md)
- [[dandelion/klaster-14/node-07|Separation of Concerns (klaster-14)]]
- [Domain-Driven Design Dasar](./node-08.md)
- [[dandelion/klaster-14/node-09|Bounded Context Mapping (klaster-14)]]
- [Adapter Pattern Eksternal](./node-10.md)
- [[dandelion/klaster-14/node-11|Strategy Pattern Dinamis (klaster-14)]]
- [Factory & Builder Pattern](./node-12.md)
- [[dandelion/klaster-14/node-13|Facade untuk Kompleksitas (klaster-14)]]
- [CQRS Ringan](./node-14.md)
- [[dandelion/klaster-14/node-15|Anti-Corruption Layer (klaster-14)]]
- [Monorepo vs Polyrepo](./node-16.md)
- [[dandelion/klaster-14/node-17|Shared Package Governance (klaster-14)]]
- [Feature Flag Architecture](./node-18.md)
- [[dandelion/klaster-14/node-19|Strangler Fig Migration (klaster-14)]]
- [Backwards Compatibility](./node-20.md)
- [[dandelion/klaster-14/node-21|Trade-Off Analysis Matrix (klaster-14)]]
- [Technical Debt Tracking](./node-22.md)
- [[dandelion/klaster-14/node-23|Evolutionary Architecture (klaster-14)]]
