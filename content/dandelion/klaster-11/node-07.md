---
title: "SLI, SLO & Error Budget"
description: "Panduan ringkas mengenai SLI, SLO & Error Budget dalam domain Infrastruktur Cloud & Observability."
order: 8
tags:
  - dandelion
  - observability
  - klaster-11
---

# SLI, SLO & Error Budget

**SLI, SLO & Error Budget** merupakan salah satu komponen penting dalam **Infrastruktur Cloud & Observability**. Pemantauan layanan produksi melalui structured logging, metrik SLA/SLO, distributed tracing, dan alerting.

## Ringkasan Konsep

Dalam praktik rekayasa perangkat lunak, penerapan **SLI, SLO & Error Budget** yang tepat membantu tim menjaga keandalan sistem, mempermudah pemeliharaan jangka panjang, dan memastikan perubahan dapat diverifikasi dengan cepat. Topik ini sangat erat kaitannya dengan **Latensi Persentil p50/p95/p99** dan menjadi fondasi sebelum melangkah ke **OpenTelemetry Instrumentation**.

## Checklist Praktik Terbaik

- [x] Pahami tujuan utama **SLI, SLO & Error Budget** sebelum menerapkannya pada fitur produksi.
- [ ] Terapkan standar yang selaras dengan prinsip **Infrastruktur Cloud & Observability**.
- [ ] Dokumentasikan keputusan penting atau batasan teknis yang ditemukan tim.

> [!TIP]
> Gunakan structured JSON logging dengan correlation ID.

## Koneksi Terkait

- Induk klaster: [[dandelion/klaster-11/index|Infrastruktur Cloud & Observability]]
- Tetangga: [OpenTelemetry Instrumentation](./node-08.md)
