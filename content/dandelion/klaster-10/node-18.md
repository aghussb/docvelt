---
title: "Artifact Retention Policy"
description: "Panduan ringkas mengenai Artifact Retention Policy dalam domain DevOps, Container & CI/CD."
order: 19
tags:
  - dandelion
  - devops
  - klaster-10
---

# Artifact Retention Policy

**Artifact Retention Policy** merupakan salah satu komponen penting dalam **DevOps, Container & CI/CD**. Otomasi build, test, dan deployment menggunakan Docker multi-stage, GitHub Actions, serta praktik rilis aman.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Artifact Retention Policy** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Changelog Otomatis** dan menjadi fondasi sebelum melangkah ke **Secrets & OIDC di CI**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Artifact Retention Policy** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **DevOps, Container & CI/CD**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Gunakan image container minimal dengan user non-root.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Secrets & OIDC di CI](./node-19.md)
