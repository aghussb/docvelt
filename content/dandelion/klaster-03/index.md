---
title: "State Management & Reaktivitas"
description: "Pengelolaan state lokal, state global lintas rute, sinkronisasi URL, dan caching data di frontend."
order: 1
tags:
  - dandelion
  - klaster-03
  - state
---

# State Management & Reaktivitas

Pengelolaan state lokal, state global lintas rute, sinkronisasi URL, dan caching data di frontend.

Pengelolaan state yang disiplin mencegah bug sinkronisasi UI, re-render berlebihan, serta memudahkan pelacakan alur data pada aplikasi kompleks.

## Prinsip Utama

- Simpan state sedekat mungkin dengan komponen yang membutuhkannya
- Gunakan URL sebagai single source of truth untuk filter dan pagination
- Selalu sediakan mekanisme reset state saat konteks berubah

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-04/index|Performa Web & Optimasi Render]]
- Jembatan seberang: [Event-Driven & Messaging](../klaster-15/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [State Lokal Berbasis Runes](./node-01.md) | Bagian inti dari State Management & Reaktivitas |
| 02 | [Derived State & Komputasi Reaktif](./node-02.md) | Bagian inti dari State Management & Reaktivitas |
| 03 | [Side Effects yang Terkendali](./node-03.md) | Bagian inti dari State Management & Reaktivitas |
| 04 | [Global Store Modular](./node-04.md) | Bagian inti dari State Management & Reaktivitas |
| 05 | [Reset State Saat Logout](./node-05.md) | Bagian inti dari State Management & Reaktivitas |
| 06 | [State di URL Query Params](./node-06.md) | Bagian inti dari State Management & Reaktivitas |
| 07 | [Optimistic UI Update](./node-07.md) | Bagian inti dari State Management & Reaktivitas |
| 08 | [Form State & Dirty Tracking](./node-08.md) | Bagian inti dari State Management & Reaktivitas |
| 09 | [Wizard & Multi-Step State](./node-09.md) | Bagian inti dari State Management & Reaktivitas |
| 10 | [Undo & Redo Stack](./node-10.md) | Bagian inti dari State Management & Reaktivitas |
| 11 | [Pagination & Cursor State](./node-11.md) | Bagian inti dari State Management & Reaktivitas |
| 12 | [Filter & Sorting Sinkron](./node-12.md) | Bagian inti dari State Management & Reaktivitas |
| 13 | [Modal & Overlay State](./node-13.md) | Bagian inti dari State Management & Reaktivitas |
| 14 | [Toast Queue Management](./node-14.md) | Bagian inti dari State Management & Reaktivitas |
| 15 | [Persistensi LocalStorage](./node-15.md) | Bagian inti dari State Management & Reaktivitas |
| 16 | [Persistensi IndexedDB](./node-16.md) | Bagian inti dari State Management & Reaktivitas |
| 17 | [Sinkronisasi Multi-Tab](./node-17.md) | Bagian inti dari State Management & Reaktivitas |
| 18 | [State Machine Dasar](./node-18.md) | Bagian inti dari State Management & Reaktivitas |
| 19 | [Race Condition Guard](./node-19.md) | Bagian inti dari State Management & Reaktivitas |
| 20 | [AbortController untuk Request](./node-20.md) | Bagian inti dari State Management & Reaktivitas |
| 21 | [Cache Invalidation Selektif](./node-21.md) | Bagian inti dari State Management & Reaktivitas |
| 22 | [Normalisasi Entity State](./node-22.md) | Bagian inti dari State Management & Reaktivitas |
| 23 | [Memory Leak Prevention](./node-23.md) | Bagian inti dari State Management & Reaktivitas |

## Tautan Node Langsung

- [[dandelion/klaster-03/node-01|State Lokal Berbasis Runes (klaster-03)]]
- [Derived State & Komputasi Reaktif](./node-02.md)
- [[dandelion/klaster-03/node-03|Side Effects yang Terkendali (klaster-03)]]
- [Global Store Modular](./node-04.md)
- [[dandelion/klaster-03/node-05|Reset State Saat Logout (klaster-03)]]
- [State di URL Query Params](./node-06.md)
- [[dandelion/klaster-03/node-07|Optimistic UI Update (klaster-03)]]
- [Form State & Dirty Tracking](./node-08.md)
- [[dandelion/klaster-03/node-09|Wizard & Multi-Step State (klaster-03)]]
- [Undo & Redo Stack](./node-10.md)
- [[dandelion/klaster-03/node-11|Pagination & Cursor State (klaster-03)]]
- [Filter & Sorting Sinkron](./node-12.md)
- [[dandelion/klaster-03/node-13|Modal & Overlay State (klaster-03)]]
- [Toast Queue Management](./node-14.md)
- [[dandelion/klaster-03/node-15|Persistensi LocalStorage (klaster-03)]]
- [Persistensi IndexedDB](./node-16.md)
- [[dandelion/klaster-03/node-17|Sinkronisasi Multi-Tab (klaster-03)]]
- [State Machine Dasar](./node-18.md)
- [[dandelion/klaster-03/node-19|Race Condition Guard (klaster-03)]]
- [AbortController untuk Request](./node-20.md)
- [[dandelion/klaster-03/node-21|Cache Invalidation Selektif (klaster-03)]]
- [Normalisasi Entity State](./node-22.md)
- [[dandelion/klaster-03/node-23|Memory Leak Prevention (klaster-03)]]
