---
title: "Secrets & OIDC di CI"
description: "Panduan ringkas mengenai Secrets & OIDC di CI dalam domain DevOps, Container & CI/CD."
order: 20
tags:
  - dandelion
  - devops
  - klaster-10
---

# Secrets & OIDC di CI

**Secrets & OIDC di CI** merupakan salah satu komponen penting dalam **DevOps, Container & CI/CD**. Otomasi build, test, dan deployment menggunakan Docker multi-stage, GitHub Actions, serta praktik rilis aman.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **Secrets & OIDC di CI** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Artifact Retention Policy** dan menjadi fondasi sebelum melangkah ke **Pre-Commit Hooks Ringan**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **Secrets & OIDC di CI** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **DevOps, Container & CI/CD**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Bangun artifact sekali dan promosikan lintas environment.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-10/index|DevOps, Container & CI/CD]]
- Tetangga: [Pre-Commit Hooks Ringan](./node-20.md)
