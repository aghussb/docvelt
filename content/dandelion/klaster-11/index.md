---
title: "Infrastruktur Cloud & Observability"
description: "Pemantauan layanan produksi melalui structured logging, metrik SLA/SLO, distributed tracing, dan alerting."
order: 1
tags:
  - dandelion
  - klaster-11
  - observability
---

# Infrastruktur Cloud & Observability

Pemantauan layanan produksi melalui structured logging, metrik SLA/SLO, distributed tracing, dan alerting.

Observability memungkinkan tim mendeteksi anomali lebih dini dan memahami akar masalah produksi dalam hitungan menit.

## Prinsip Utama

- Gunakan structured JSON logging dengan correlation ID
- Alert harus actionable dan berorientasi gejala pengguna
- Lacak latensi p50, p95, dan p99 bukan hanya rata-rata

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-12/index|Pengujian Otomatis & QA]]
- Jembatan seberang: [Manajemen Proyek & Agile](../klaster-23/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Structured JSON Logging](./node-01.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 02 | [Correlation & Trace ID](./node-02.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 03 | [Level Log (Debug–Error)](./node-03.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 04 | [Tiga Pilar Observability](./node-04.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 05 | [Metrik Golden Signals](./node-05.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 06 | [Latensi Persentil p50/p95/p99](./node-06.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 07 | [SLI, SLO & Error Budget](./node-07.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 08 | [OpenTelemetry Instrumentation](./node-08.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 09 | [Distributed Tracing Span](./node-09.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 10 | [Dashboard Grafana Efektif](./node-10.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 11 | [Alerting Anti-Fatigue](./node-11.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 12 | [Uptime & Synthetic Check](./node-12.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 13 | [Reverse Proxy & TLS Otomatis](./node-13.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 14 | [Load Balancing Layer 7](./node-14.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 15 | [CDN & Edge Caching](./node-15.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 16 | [Auto-Scaling Horizontal](./node-16.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 17 | [DNS & Failover Strategy](./node-17.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 18 | [Cost Monitoring Cloud](./node-18.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 19 | [Log Retention & Rotation](./node-19.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 20 | [Profiling CPU di Produksi](./node-20.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 21 | [Disaster Recovery Drill](./node-21.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 22 | [Capacity Planning Berkala](./node-22.md) | Bagian inti dari Infrastruktur Cloud & Observability |
| 23 | [Runbook Observability](./node-23.md) | Bagian inti dari Infrastruktur Cloud & Observability |

## Tautan Node Langsung

- [[dandelion/klaster-11/node-01|Structured JSON Logging (klaster-11)]]
- [Correlation & Trace ID](./node-02.md)
- [[dandelion/klaster-11/node-03|Level Log (Debug–Error) (klaster-11)]]
- [Tiga Pilar Observability](./node-04.md)
- [[dandelion/klaster-11/node-05|Metrik Golden Signals (klaster-11)]]
- [Latensi Persentil p50/p95/p99](./node-06.md)
- [[dandelion/klaster-11/node-07|SLI, SLO & Error Budget (klaster-11)]]
- [OpenTelemetry Instrumentation](./node-08.md)
- [[dandelion/klaster-11/node-09|Distributed Tracing Span (klaster-11)]]
- [Dashboard Grafana Efektif](./node-10.md)
- [[dandelion/klaster-11/node-11|Alerting Anti-Fatigue (klaster-11)]]
- [Uptime & Synthetic Check](./node-12.md)
- [[dandelion/klaster-11/node-13|Reverse Proxy & TLS Otomatis (klaster-11)]]
- [Load Balancing Layer 7](./node-14.md)
- [[dandelion/klaster-11/node-15|CDN & Edge Caching (klaster-11)]]
- [Auto-Scaling Horizontal](./node-16.md)
- [[dandelion/klaster-11/node-17|DNS & Failover Strategy (klaster-11)]]
- [Cost Monitoring Cloud](./node-18.md)
- [[dandelion/klaster-11/node-19|Log Retention & Rotation (klaster-11)]]
- [Profiling CPU di Produksi](./node-20.md)
- [[dandelion/klaster-11/node-21|Disaster Recovery Drill (klaster-11)]]
- [Capacity Planning Berkala](./node-22.md)
- [[dandelion/klaster-11/node-23|Runbook Observability (klaster-11)]]
