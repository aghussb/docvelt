---
title: "Blue-Green Deployment"
description: "Panduan ringkas mengenai Blue-Green Deployment dalam domain DevOps, Container & CI/CD."
order: 13
tags:
  - dandelion
  - devops
  - klaster-10
---

# Blue-Green Deployment

**Blue-Green Deployment** merupakan salah satu komponen penting dalam **DevOps, Container & CI/CD**. Otomasi build, test, dan deployment menggunakan Docker multi-stage, GitHub Actions, serta praktik rilis aman.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Blue-Green Deployment** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Deployment GitHub Pages** dan menjadi fondasi sebelum melangkah ke **Canary Release Strategy**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Blue-Green Deployment** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **DevOps, Container & CI/CD**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Gunakan image container minimal dengan user non-root.

## Koneksi Terkait

- Induk klaster: [Pusat Dandelion Constellation](./index.md)
- Tetangga: [Canary Release Strategy](./node-13.md)
