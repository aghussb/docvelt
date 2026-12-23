---
title: "DevOps, Container & CI/CD"
description: "Otomasi build, test, dan deployment menggunakan Docker multi-stage, GitHub Actions, serta praktik rilis aman."
order: 1
tags:
  - dandelion
  - klaster-10
  - devops
---

# DevOps, Container & CI/CD

Otomasi build, test, dan deployment menggunakan Docker multi-stage, GitHub Actions, serta praktik rilis aman.

Pipeline CI/CD yang cepat dan konsisten menurunkan risiko human error sekaligus mempercepat siklus pengiriman fitur.

## Prinsip Utama

- Bangun artifact sekali dan promosikan lintas environment
- Jalankan linting, type-check, dan test pada setiap pull request
- Gunakan image container minimal dengan user non-root

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-11/index|Infrastruktur Cloud & Observability]]
- Jembatan seberang: [Reliabilitas & Incident Response](../klaster-22/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Dockerfile Multi-Stage Build](./node-01.md) | Bagian inti dari DevOps, Container & CI/CD |
| 02 | [User Non-Root pada Container](./node-02.md) | Bagian inti dari DevOps, Container & CI/CD |
| 03 | [Layer Caching & .dockerignore](./node-03.md) | Bagian inti dari DevOps, Container & CI/CD |
| 04 | [Docker Compose Lokal](./node-04.md) | Bagian inti dari DevOps, Container & CI/CD |
| 05 | [Volume Persisten & Network](./node-05.md) | Bagian inti dari DevOps, Container & CI/CD |
| 06 | [GitHub Actions Workflow](./node-06.md) | Bagian inti dari DevOps, Container & CI/CD |
| 07 | [Caching Dependensi CI](./node-07.md) | Bagian inti dari DevOps, Container & CI/CD |
| 08 | [Matrix Testing Multi-Versi](./node-08.md) | Bagian inti dari DevOps, Container & CI/CD |
| 09 | [Automated Linting & Format](./node-09.md) | Bagian inti dari DevOps, Container & CI/CD |
| 10 | [Static Security Scanning](./node-10.md) | Bagian inti dari DevOps, Container & CI/CD |
| 11 | [Deployment GitHub Pages](./node-11.md) | Bagian inti dari DevOps, Container & CI/CD |
| 12 | [Blue-Green Deployment](./node-12.md) | Bagian inti dari DevOps, Container & CI/CD |
| 13 | [Canary Release Strategy](./node-13.md) | Bagian inti dari DevOps, Container & CI/CD |
| 14 | [Rollback Otomatis & Manual](./node-14.md) | Bagian inti dari DevOps, Container & CI/CD |
| 15 | [Environment Parity Dev/Prod](./node-15.md) | Bagian inti dari DevOps, Container & CI/CD |
| 16 | [Semantic Versioning & Tag](./node-16.md) | Bagian inti dari DevOps, Container & CI/CD |
| 17 | [Changelog Otomatis](./node-17.md) | Bagian inti dari DevOps, Container & CI/CD |
| 18 | [Artifact Retention Policy](./node-18.md) | Bagian inti dari DevOps, Container & CI/CD |
| 19 | [Secrets & OIDC di CI](./node-19.md) | Bagian inti dari DevOps, Container & CI/CD |
| 20 | [Pre-Commit Hooks Ringan](./node-20.md) | Bagian inti dari DevOps, Container & CI/CD |
| 21 | [Healthcheck Container](./node-21.md) | Bagian inti dari DevOps, Container & CI/CD |
| 22 | [Resource Limits CPU/Memori](./node-22.md) | Bagian inti dari DevOps, Container & CI/CD |
| 23 | [Infrastructure as Code Dasar](./node-23.md) | Bagian inti dari DevOps, Container & CI/CD |

## Tautan Node Langsung

- [[dandelion/klaster-10/node-01|Dockerfile Multi-Stage Build (klaster-10)]]
- [User Non-Root pada Container](./node-02.md)
- [[dandelion/klaster-10/node-03|Layer Caching & .dockerignore (klaster-10)]]
- [Docker Compose Lokal](./node-04.md)
- [[dandelion/klaster-10/node-05|Volume Persisten & Network (klaster-10)]]
- [GitHub Actions Workflow](./node-06.md)
- [[dandelion/klaster-10/node-07|Caching Dependensi CI (klaster-10)]]
- [Matrix Testing Multi-Versi](./node-08.md)
- [[dandelion/klaster-10/node-09|Automated Linting & Format (klaster-10)]]
- [Static Security Scanning](./node-10.md)
- [[dandelion/klaster-10/node-11|Deployment GitHub Pages (klaster-10)]]
- [Blue-Green Deployment](./node-12.md)
- [[dandelion/klaster-10/node-13|Canary Release Strategy (klaster-10)]]
- [Rollback Otomatis & Manual](./node-14.md)
- [[dandelion/klaster-10/node-15|Environment Parity Dev/Prod (klaster-10)]]
- [Semantic Versioning & Tag](./node-16.md)
- [[dandelion/klaster-10/node-17|Changelog Otomatis (klaster-10)]]
- [Artifact Retention Policy](./node-18.md)
- [[dandelion/klaster-10/node-19|Secrets & OIDC di CI (klaster-10)]]
- [Pre-Commit Hooks Ringan](./node-20.md)
- [[dandelion/klaster-10/node-21|Healthcheck Container (klaster-10)]]
- [Resource Limits CPU/Memori](./node-22.md)
- [[dandelion/klaster-10/node-23|Infrastructure as Code Dasar (klaster-10)]]
