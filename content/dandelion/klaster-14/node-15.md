---
title: "Anti-Corruption Layer"
description: "Panduan ringkas mengenai Anti-Corruption Layer dalam domain Pola Arsitektur Perangkat Lunak."
order: 16
tags:
  - dandelion
  - architecture
  - klaster-14
---

# Anti-Corruption Layer

**Anti-Corruption Layer** merupakan salah satu komponen penting dalam **Pola Arsitektur Perangkat Lunak**. Prinsip modular monolith, hexagonal architecture, boundary antar domain, serta pencatatan keputusan arsitektur (ADR).

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Anti-Corruption Layer** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **CQRS Ringan** dan menjadi fondasi sebelum melangkah ke **Monorepo vs Polyrepo**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Anti-Corruption Layer** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Pola Arsitektur Perangkat Lunak**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Minimalkan coupling antar modul dan maksimalkan kohesi.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-14/index|Pola Arsitektur Perangkat Lunak]]
- Tetangga: [Monorepo vs Polyrepo](./node-16.md)
