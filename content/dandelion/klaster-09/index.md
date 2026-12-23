---
title: "Autentikasi, Otorisasi & Keamanan"
description: "Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia."
order: 1
tags:
  - dandelion
  - klaster-09
  - security
---

# Autentikasi, Otorisasi & Keamanan

Perlindungan aplikasi web dari OWASP Top 10, manajemen sesi aman, RBAC, sanitasi output, dan pengelolaan rahasia.

Keamanan aplikasi harus dibangun sejak perancangan awal dengan prinsip least privilege dan pertahanan berlapis.

## Prinsip Utama

- Jangan pernah mempercayai input dari klien tanpa validasi
- Simpan secret hanya di environment privat sisi server
- Sanitasi setiap konten HTML dinamis sebelum dirender

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-10/index|DevOps, Container & CI/CD]]
- Jembatan seberang: [Kinerja Jaringan & Protokol Web](../klaster-21/index.md)
- Lintas koleksi: [[docvelt/guide/markdown]]

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Autentikasi Cookie HttpOnly](./node-01.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 02 | [JWT & Rotasi Refresh Token](./node-02.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 03 | [Hashing Password (Argon2/bcrypt)](./node-03.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 04 | [Role-Based Access Control (RBAC)](./node-04.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 05 | [Attribute-Based Access (ABAC)](./node-05.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 06 | [Proteksi CSRF & SameSite](./node-06.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 07 | [Pencegahan XSS & Sanitasi](./node-07.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 08 | [Parameterized Query (Anti-SQLi)](./node-08.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 09 | [Content Security Policy (CSP)](./node-09.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 10 | [Security Headers HTTP](./node-10.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 11 | [Perlindungan SSRF](./node-11.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 12 | [Path Traversal Prevention](./node-12.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 13 | [Validasi Upload File & MIME](./node-13.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 14 | [Secret Management & Rotasi](./node-14.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 15 | [Multi-Factor Auth (MFA/TOTP)](./node-15.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 16 | [OAuth 2.0 & OpenID Connect](./node-16.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 17 | [Session Expiration & Revoke](./node-17.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 18 | [Brute Force Protection](./node-18.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 19 | [Dependency Audit (npm audit)](./node-19.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 20 | [Principle of Least Privilege](./node-20.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 21 | [Logging Tanpa Data Sensitif](./node-21.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 22 | [Enkripsi Data at Rest & Transit](./node-22.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |
| 23 | [Threat Modeling Sederhana](./node-23.md) | Bagian inti dari Autentikasi, Otorisasi & Keamanan |

## Tautan Node Langsung

- [[dandelion/klaster-09/node-01|Autentikasi Cookie HttpOnly (klaster-09)]]
- [JWT & Rotasi Refresh Token](./node-02.md)
- [[dandelion/klaster-09/node-03|Hashing Password (Argon2/bcrypt) (klaster-09)]]
- [Role-Based Access Control (RBAC)](./node-04.md)
- [[dandelion/klaster-09/node-05|Attribute-Based Access (ABAC) (klaster-09)]]
- [Proteksi CSRF & SameSite](./node-06.md)
- [[dandelion/klaster-09/node-07|Pencegahan XSS & Sanitasi (klaster-09)]]
- [Parameterized Query (Anti-SQLi)](./node-08.md)
- [[dandelion/klaster-09/node-09|Content Security Policy (CSP) (klaster-09)]]
- [Security Headers HTTP](./node-10.md)
- [[dandelion/klaster-09/node-11|Perlindungan SSRF (klaster-09)]]
- [Path Traversal Prevention](./node-12.md)
- [[dandelion/klaster-09/node-13|Validasi Upload File & MIME (klaster-09)]]
- [Secret Management & Rotasi](./node-14.md)
- [[dandelion/klaster-09/node-15|Multi-Factor Auth (MFA/TOTP) (klaster-09)]]
- [OAuth 2.0 & OpenID Connect](./node-16.md)
- [[dandelion/klaster-09/node-17|Session Expiration & Revoke (klaster-09)]]
- [Brute Force Protection](./node-18.md)
- [[dandelion/klaster-09/node-19|Dependency Audit (npm audit) (klaster-09)]]
- [Principle of Least Privilege](./node-20.md)
- [[dandelion/klaster-09/node-21|Logging Tanpa Data Sensitif (klaster-09)]]
- [Enkripsi Data at Rest & Transit](./node-22.md)
- [[dandelion/klaster-09/node-23|Threat Modeling Sederhana (klaster-09)]]
