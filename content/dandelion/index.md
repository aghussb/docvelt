---
title: Dandelion Constellation
description: Basis pengetahuan rekayasa perangkat lunak 601 node yang terorganisasi dalam 24 domain utama, 24 topik penghubung lintas disiplin, dan jembatan lintas koleksi.
order: 1
tags:
  - demo
  - graph
  - dandelion
  - knowledge-base
---

# Dandelion Constellation

**Dandelion Constellation** adalah basis pengetahuan terstruktur berisi **601 dokumen** yang dirancang sekaligus sebagai *knowledge graph* rekayasa perangkat lunak dan uji visualisasi jaringan padat pada halaman `/graph`.

> [!TIP]
> Buka halaman **Graph & Mind Map** (`/graph`) untuk melihat bagaimana 24 domain utama (*klaster*) dan 24 konsep lintas disiplin (*orbit*) saling terhubung membentuk bola konstelasi dandelion.

## Struktur Koleksi

| Lapisan | Jumlah | Peran |
| :--- | :---: | :--- |
| Pusat (`index.md`) | 1 | Peta utama dan gerbang lintas koleksi |
| Orbit (`orbit-01`–`orbit-24`) | 24 | Konsep lintas disiplin yang menjembatani banyak domain |
| Klaster (`klaster-01`–`klaster-24`) | 24 | Indeks domain utama rekayasa perangkat lunak |
| Node Daun (`node-01`–`node-23`) | 552 | Catatan topik praktis spesifik di dalam masing-masing domain |

## 24 Domain Utama (Klaster)

| No | Domain | Fokus Utama |
| :---: | :--- | :--- |
| 01 | [Arsitektur Frontend Modern](./klaster-01/index.md) | Pola perancangan aplikasi web sisi klien dan hybrid menggunakan SSR, SSG, islands, serta modularisasi komponen. |
| 02 | [Desain UI & Sistem Desain](./klaster-02/index.md) | Fondasi visual yang konsisten melalui design token, tipografi, grid layout, dan pustaka komponen UI. |
| 03 | [State Management & Reaktivitas](./klaster-03/index.md) | Pengelolaan state lokal, state global lintas rute, sinkronisasi URL, dan caching data di frontend. |
| 04 | [Performa Web & Optimasi Render](./klaster-04/index.md) | Teknik meningkatkan kecepatan muat, responsivitas interaksi, serta efisiensi bundle dan aset web. |
| 05 | [Aksesibilitas (a11y) & Inklusivitas](./klaster-05/index.md) | Standar WCAG untuk memastikan aplikasi web dapat digunakan semua orang termasuk pengguna keyboard dan pembaca layar. |
| 06 | [Arsitektur Backend & API Design](./klaster-06/index.md) | Perancangan layanan server, kontrak REST/JSON yang konsisten, validasi input, serta manajemen error yang rapi. |
| 07 | [Basis Data Relasional & SQL](./klaster-07/index.md) | Pemodelan skema relasional, normalisasi, indexing, transaksi ACID, serta optimasi kueri PostgreSQL/MySQL. |
| 08 | [Basis Data NoSQL & Cache](./klaster-08/index.md) | Pemanfaatan Redis, document store, strategi caching berlapis, TTL, dan pencegahan cache stampede. |
| 09 | [Autentikasi, Otorisasi & Keamanan](./klaster-09/index.md) | Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia. |
| 10 | [DevOps, Container & CI/CD](./klaster-10/index.md) | Otomasi build, test, dan deployment menggunakan Docker multi-stage, GitHub Actions, serta praktik rilis aman. |
| 11 | [Infrastruktur Cloud & Observability](./klaster-11/index.md) | Pemantauan layanan produksi melalui structured logging, metrik SLA/SLO, distributed tracing, dan alerting. |
| 12 | [Pengujian Otomatis & QA](./klaster-12/index.md) | Strategi unit test, integration test, end-to-end test, serta verifikasi kontrak API menggunakan Vitest dan Playwright. |
| 13 | [TypeScript & Kualitas Kode](./klaster-13/index.md) | Pemanfaatan strict typing, type narrowing, konvensi penamaan, KISS/YAGNI, serta audit kualitas kode. |
| 14 | [Pola Arsitektur Perangkat Lunak](./klaster-14/index.md) | Prinsip modular monolith, hexagonal architecture, boundary antar domain, serta pencatatan keputusan arsitektur (ADR). |
| 15 | [Event-Driven & Messaging](./klaster-15/index.md) | Komunikasi asinkron menggunakan antrean pesan, pub/sub, outbox pattern, serta penanganan retry dan dead-letter queue. |
| 16 | [Search Engine & Indexing](./klaster-16/index.md) | Implementasi pencarian cepat dari fuzzy filter sisi klien hingga Pagefind statis dan full-text search server. |
| 17 | [Dokumentasi Teknis & DX](./klaster-17/index.md) | Praktik menulis dokumentasi efektif, docs-as-code, diagram visual, wiki-link, dan kesehatan tautan dokumentasi. |
| 18 | [Mobile & Cross-Platform](./klaster-18/index.md) | Pengalaman web responsif mobile-first, safe-area inset, gesture sentuh, PWA, dan navigasi bottom bar. |
| 19 | [Analitik Produk & Telemetri](./klaster-19/index.md) | Pengukuran penggunaan fitur, funnel konversi, retensi pengguna, serta privasi data analitik. |
| 20 | [Kolaborasi Git & Code Review](./klaster-20/index.md) | Alur branching bersih, conventional commits, ukuran pull request ideal, dan etika code review konstruktif. |
| 21 | [Kinerja Jaringan & Protokol Web](./klaster-21/index.md) | Dasar HTTP/2, HTTP/3, TLS, WebSocket, Server-Sent Events, DNS, dan optimasi latensi lintas jaringan. |
| 22 | [Reliabilitas & Incident Response](./klaster-22/index.md) | Manajemen insiden produksi, blameless postmortem, circuit breaker, graceful degradation, dan kesiapan on-call. |
| 23 | [Manajemen Proyek & Agile](./klaster-23/index.md) | Perencanaan iteratif, penulisan user story tajam, prioritas backlog, estimasi realistis, dan retrospektif tim. |
| 24 | [Otomasi AI & Tooling Developer](./klaster-24/index.md) | Pemanfaatan asisten AI, otomatisasi skrip developer, evaluasi output otomatis, dan tata kelola aturan agen. |

## 24 Topik Lintas Disiplin (Orbit)

| No | Topik Orbit | Ringkasan |
| :---: | :--- | :--- |
| 01 | [Skalabilitas Horizontal & Vertikal](./orbit-01.md) | Menyelaraskan arsitektur frontend, backend, dan cache agar sistem mampu tumbuh seiring lonjakan pengguna. |
| 02 | [Konsistensi Desain & Aksesibilitas](./orbit-02.md) | Menghubungkan sistem desain dengan standar WCAG agar komponen tampil konsisten sekaligus inklusif. |
| 03 | [Keamanan Berlapis (Defense in Depth)](./orbit-03.md) | Menerapkan validasi, sanitasi, otorisasi, dan header keamanan di setiap lapisan aplikasi. |
| 04 | [Observability End-to-End](./orbit-04.md) | Menggabungkan log terstruktur, metrik SLA, dan tracing dari browser hingga basis data. |
| 05 | [Siklus Rilis Cepat & Aman](./orbit-05.md) | Memadukan testing otomatis, CI/CD, dan rollback terkendali untuk pengiriman fitur yang stabil. |
| 06 | [Developer Experience (DX)](./orbit-06.md) | Meningkatkan kenyamanan tim lewat dokumentasi jelas, TypeScript ketat, dan otomasi tooling. |
| 07 | [Performa Muat & Interaksi](./orbit-07.md) | Menyatukan optimasi bundle, caching HTTP, dan efisiensi kueri backend untuk latensi rendah. |
| 08 | [Ketahanan Terhadap Kegagalan](./orbit-08.md) | Menerapkan timeout, retry terukur, circuit breaker, dan degradasi anggun saat dependensi terganggu. |
| 09 | [Kualitas Data & Integritas](./orbit-09.md) | Menjaga akurasi data dari validasi API, constraint SQL, hingga skema event berversi. |
| 10 | [Pengalaman Mobile & Responsif](./orbit-10.md) | Memastikan fitur penting tetap nyaman diakses pada layar kecil dengan jaringan terbatas. |
| 11 | [Docs-as-Code & Knowledge Graph](./orbit-11.md) | Menghubungkan kode, keputusan arsitektur, dan runbook dalam satu graf pengetahuan yang hidup. |
| 12 | [Tata Kelola Technical Debt](./orbit-12.md) | Menyeimbangkan kecepatan rilis fitur baru dengan refactoring bertahap dan test regresi. |
| 13 | [Pencarian Cepat & Relevan](./orbit-13.md) | Menggabungkan indeks statis, fuzzy search, dan metadata tag agar informasi mudah ditemukan. |
| 14 | [Idempotency & Keandalan Mutasi](./orbit-14.md) | Mencegah duplikasi efek samping pada endpoint API, job terjadwal, dan consumer antrean. |
| 15 | [Privacy by Design](./orbit-15.md) | Meminimalkan pengumpulan data pribadi sejak perancangan telemetri, log, dan analitik produk. |
| 16 | [Progressive Enhancement](./orbit-16.md) | Membangun fondasi HTML semantik yang bekerja dulu sebelum memperkaya dengan interaktivitas JS. |
| 17 | [Boundary Modul & Kohesi](./orbit-17.md) | Memisahkan tanggung jawab antar domain agar perubahan satu area tidak merembet ke area lain. |
| 18 | [Automation & Scripting Hygiene](./orbit-18.md) | Memilih skrip deterministik yang mudah diuji untuk build, audit, dan pemeliharaan rutin. |
| 19 | [Zero-Downtime Operations](./orbit-19.md) | Mengelola migrasi skema, deploy container, dan pembaruan konfigurasi tanpa memutus layanan. |
| 20 | [Feedback Loop Singkat](./orbit-20.md) | Memperpendek jarak dari perubahan kode ke verifikasi otomatis melalui test cepat dan preview. |
| 21 | [Kontrak API yang Stabil](./orbit-21.md) | Menjaga kesepakatan payload antara frontend, backend, dan konsumen eksternal dengan validasi ketat. |
| 22 | [Kolaborasi Lintas Disiplin](./orbit-22.md) | Menyelaraskan bahasa antara engineer, desainer, QA, dan produk melalui dokumentasi ringkas. |
| 23 | [Efisiensi Biaya Infrastruktur](./orbit-23.md) | Mengoptimalkan ukuran aset, caching, dan alokasi container agar biaya operasional tetap sehat. |
| 24 | [Siap Berkembang (Maintainability)](./orbit-24.md) | Menulis kode dan dokumentasi yang mudah dipahami enam bulan kemudian oleh anggota tim baru. |

## Jembatan Lintas Koleksi

- [[docvelt/index]] *(jembatan wiki-link ke Pengantar docvelt)*
- [Panduan Markdown (docvelt)](../docvelt/guide/markdown.md) *(jembatan link relatif ke docvelt)*
- [[docvelt/guide/mermaid]] *(jembatan ke Mermaid di docvelt)*
- [[graph-demo/index]] *(jembatan ke Graph Demo)*
- [Nesting Hell Test](../nesting-hell/index.md) *(jembatan ke Nesting Hell)*
- [[boilerplate-rule/README]] *(jembatan ke boilerplate-rule)*

## Peta Tautan Graf Lengkap

- [[dandelion/orbit-01|Orbit 01: Skalabilitas Horizontal & Vertikal]]
- [Orbit 02: Konsistensi Desain & Aksesibilitas](./orbit-02.md)
- [[dandelion/orbit-03|Orbit 03: Keamanan Berlapis (Defense in Depth)]]
- [Orbit 04: Observability End-to-End](./orbit-04.md)
- [[dandelion/orbit-05|Orbit 05: Siklus Rilis Cepat & Aman]]
- [Orbit 06: Developer Experience (DX)](./orbit-06.md)
- [[dandelion/orbit-07|Orbit 07: Performa Muat & Interaksi]]
- [Orbit 08: Ketahanan Terhadap Kegagalan](./orbit-08.md)
- [[dandelion/orbit-09|Orbit 09: Kualitas Data & Integritas]]
- [Orbit 10: Pengalaman Mobile & Responsif](./orbit-10.md)
- [[dandelion/orbit-11|Orbit 11: Docs-as-Code & Knowledge Graph]]
- [Orbit 12: Tata Kelola Technical Debt](./orbit-12.md)
- [[dandelion/orbit-13|Orbit 13: Pencarian Cepat & Relevan]]
- [Orbit 14: Idempotency & Keandalan Mutasi](./orbit-14.md)
- [[dandelion/orbit-15|Orbit 15: Privacy by Design]]
- [Orbit 16: Progressive Enhancement](./orbit-16.md)
- [[dandelion/orbit-17|Orbit 17: Boundary Modul & Kohesi]]
- [Orbit 18: Automation & Scripting Hygiene](./orbit-18.md)
- [[dandelion/orbit-19|Orbit 19: Zero-Downtime Operations]]
- [Orbit 20: Feedback Loop Singkat](./orbit-20.md)
- [[dandelion/orbit-21|Orbit 21: Kontrak API yang Stabil]]
- [Orbit 22: Kolaborasi Lintas Disiplin](./orbit-22.md)
- [[dandelion/orbit-23|Orbit 23: Efisiensi Biaya Infrastruktur]]
- [Orbit 24: Siap Berkembang (Maintainability)](./orbit-24.md)
- [[dandelion/klaster-01/index|Arsitektur Frontend Modern]]
- [Desain UI & Sistem Desain](./klaster-02/index.md)
- [[dandelion/klaster-03/index|State Management & Reaktivitas]]
- [Performa Web & Optimasi Render](./klaster-04/index.md)
- [[dandelion/klaster-05/index|Aksesibilitas (a11y) & Inklusivitas]]
- [Arsitektur Backend & API Design](./klaster-06/index.md)
- [[dandelion/klaster-07/index|Basis Data Relasional & SQL]]
- [Basis Data NoSQL & Cache](./klaster-08/index.md)
- [[dandelion/klaster-09/index|Autentikasi, Otorisasi & Keamanan]]
- [DevOps, Container & CI/CD](./klaster-10/index.md)
- [[dandelion/klaster-11/index|Infrastruktur Cloud & Observability]]
- [Pengujian Otomatis & QA](./klaster-12/index.md)
- [[dandelion/klaster-13/index|TypeScript & Kualitas Kode]]
- [Pola Arsitektur Perangkat Lunak](./klaster-14/index.md)
- [[dandelion/klaster-15/index|Event-Driven & Messaging]]
- [Search Engine & Indexing](./klaster-16/index.md)
- [[dandelion/klaster-17/index|Dokumentasi Teknis & DX]]
- [Mobile & Cross-Platform](./klaster-18/index.md)
- [[dandelion/klaster-19/index|Analitik Produk & Telemetri]]
- [Kolaborasi Git & Code Review](./klaster-20/index.md)
- [[dandelion/klaster-21/index|Kinerja Jaringan & Protokol Web]]
- [Reliabilitas & Incident Response](./klaster-22/index.md)
- [[dandelion/klaster-23/index|Manajemen Proyek & Agile]]
- [Otomasi AI & Tooling Developer](./klaster-24/index.md)
