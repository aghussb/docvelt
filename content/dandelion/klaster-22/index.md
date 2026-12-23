---
title: "Reliabilitas & Incident Response"
description: "Manajemen insiden produksi, blameless postmortem, circuit breaker, graceful degradation, dan kesiapan on-call."
order: 1
tags:
  - dandelion
  - klaster-22
  - reliability
---

# Reliabilitas & Incident Response

Manajemen insiden produksi, blameless postmortem, circuit breaker, graceful degradation, dan kesiapan on-call.

Setiap sistem pasti menghadapi kegagalan; reliabilitas ditentukan oleh seberapa cepat tim mendeteksi, memulihkan, dan belajar.

## Prinsip Utama

- Fokus memulihkan layanan terlebih dahulu sebelum mencari penyebab detail
- Lakukan postmortem tanpa menyalahkan individu (blameless)
- Siapkan degradasi anggun ketika dependensi eksternal gagal

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-23/index|Manajemen Proyek & Agile]]
- Jembatan seberang: [DevOps, Container & CI/CD](../klaster-10/index.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Klasifikasi Severity Insiden](./node-01.md) | Bagian inti dari Reliabilitas & Incident Response |
| 02 | [Peran Incident Commander](./node-02.md) | Bagian inti dari Reliabilitas & Incident Response |
| 03 | [Komunikasi Status Insiden](./node-03.md) | Bagian inti dari Reliabilitas & Incident Response |
| 04 | [Triase & Isolasi Masalah](./node-04.md) | Bagian inti dari Reliabilitas & Incident Response |
| 05 | [Mitigasi Cepat & Rollback](./node-05.md) | Bagian inti dari Reliabilitas & Incident Response |
| 06 | [Circuit Breaker Pattern](./node-06.md) | Bagian inti dari Reliabilitas & Incident Response |
| 07 | [Bulkhead Resource Isolation](./node-07.md) | Bagian inti dari Reliabilitas & Incident Response |
| 08 | [Fallback & Graceful Degradation](./node-08.md) | Bagian inti dari Reliabilitas & Incident Response |
| 09 | [Timeout & Retry Budget](./node-09.md) | Bagian inti dari Reliabilitas & Incident Response |
| 10 | [Chaos Engineering Sederhana](./node-10.md) | Bagian inti dari Reliabilitas & Incident Response |
| 11 | [Blameless Postmortem](./node-11.md) | Bagian inti dari Reliabilitas & Incident Response |
| 12 | [Timeline Analisis Insiden](./node-12.md) | Bagian inti dari Reliabilitas & Incident Response |
| 13 | [Root Cause Analysis (5 Whys)](./node-13.md) | Bagian inti dari Reliabilitas & Incident Response |
| 14 | [Action Items Pencegahan](./node-14.md) | Bagian inti dari Reliabilitas & Incident Response |
| 15 | [Rotasi On-Call Sehat](./node-15.md) | Bagian inti dari Reliabilitas & Incident Response |
| 16 | [Runbook Eskalasi Masalah](./node-16.md) | Bagian inti dari Reliabilitas & Incident Response |
| 17 | [Maintenance Window Aman](./node-17.md) | Bagian inti dari Reliabilitas & Incident Response |
| 18 | [Backup Verification Rutin](./node-18.md) | Bagian inti dari Reliabilitas & Incident Response |
| 19 | [Recovery Time Objective (RTO)](./node-19.md) | Bagian inti dari Reliabilitas & Incident Response |
| 20 | [Recovery Point Objective (RPO)](./node-20.md) | Bagian inti dari Reliabilitas & Incident Response |
| 21 | [Game Day Simulasi Insiden](./node-21.md) | Bagian inti dari Reliabilitas & Incident Response |
| 22 | [Post-Incident Review Forum](./node-22.md) | Bagian inti dari Reliabilitas & Incident Response |
| 23 | [Tracking MTTR & MTTD](./node-23.md) | Bagian inti dari Reliabilitas & Incident Response |

## Tautan Node Langsung

- [[dandelion/klaster-22/node-01|Klasifikasi Severity Insiden (klaster-22)]]
- [Peran Incident Commander](./node-02.md)
- [[dandelion/klaster-22/node-03|Komunikasi Status Insiden (klaster-22)]]
- [Triase & Isolasi Masalah](./node-04.md)
- [[dandelion/klaster-22/node-05|Mitigasi Cepat & Rollback (klaster-22)]]
- [Circuit Breaker Pattern](./node-06.md)
- [[dandelion/klaster-22/node-07|Bulkhead Resource Isolation (klaster-22)]]
- [Fallback & Graceful Degradation](./node-08.md)
- [[dandelion/klaster-22/node-09|Timeout & Retry Budget (klaster-22)]]
- [Chaos Engineering Sederhana](./node-10.md)
- [[dandelion/klaster-22/node-11|Blameless Postmortem (klaster-22)]]
- [Timeline Analisis Insiden](./node-12.md)
- [[dandelion/klaster-22/node-13|Root Cause Analysis (5 Whys) (klaster-22)]]
- [Action Items Pencegahan](./node-14.md)
- [[dandelion/klaster-22/node-15|Rotasi On-Call Sehat (klaster-22)]]
- [Runbook Eskalasi Masalah](./node-16.md)
- [[dandelion/klaster-22/node-17|Maintenance Window Aman (klaster-22)]]
- [Backup Verification Rutin](./node-18.md)
- [[dandelion/klaster-22/node-19|Recovery Time Objective (RTO) (klaster-22)]]
- [Recovery Point Objective (RPO)](./node-20.md)
- [[dandelion/klaster-22/node-21|Game Day Simulasi Insiden (klaster-22)]]
- [Post-Incident Review Forum](./node-22.md)
- [[dandelion/klaster-22/node-23|Tracking MTTR & MTTD (klaster-22)]]
