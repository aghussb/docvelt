---
title: "TypeScript & Kualitas Kode"
description: "Pemanfaatan strict typing, type narrowing, konvensi penamaan, KISS/YAGNI, serta audit kualitas kode."
order: 1
tags:
  - dandelion
  - klaster-13
  - typescript
---

# TypeScript & Kualitas Kode

Pemanfaatan strict typing, type narrowing, konvensi penamaan, KISS/YAGNI, serta audit kualitas kode.

TypeScript ketat dan disiplin kode sederhana mencegah ratusan bug runtime serta memudahkan kolaborasi jangka panjang.

## Prinsip Utama

- Aktifkan strict mode tanpa memakai any secara sembarangan
- Utamakan kesederhanaan (KISS) dan hindari over-engineering (YAGNI)
- Pisahkan tipe domain bersama agar menjadi satu sumber kebenaran

## Navigasi Klaster

- Pusat: [[dandelion/index|Pusat Dandelion Constellation]]
- Klaster tetangga: [[dandelion/klaster-14/index|Pola Arsitektur Perangkat Lunak]]
- Jembatan seberang: [Arsitektur Frontend Modern](../klaster-01/index.md)
- Lintas koleksi: [boilerplate-rule](../../boilerplate-rule/README.md)

## Daftar Topik Inti (23 Node)

| No | Topik | Keterangan |
| :---: | :--- | :--- |
| 01 | [Strict Mode tsconfig.json](./node-01.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 02 | [Discriminated Unions](./node-02.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 03 | [Type Narrowing & Guards](./node-03.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 04 | [Generics yang Praktis](./node-04.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 05 | [Utility Types Bawaan](./node-05.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 06 | [Inferensi Tipe Otomatis](./node-06.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 07 | [Menghindari Tipe any](./node-07.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 08 | [Validasi Runtime + Tipe](./node-08.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 09 | [Konvensi Penamaan File](./node-09.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 10 | [Modularisasi Fungsi Kecil](./node-10.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 11 | [Early Return & Guard Clause](./node-11.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 12 | [Menghindari Duplikasi Prematur](./node-12.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 13 | [Prinsip KISS & YAGNI](./node-13.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 14 | [Clean Error Messages](./node-14.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 15 | [Exhaustive Switch Check](./node-15.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 16 | [Readonly & Immutability](./node-16.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 17 | [Path Alias $lib Bersih](./node-17.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 18 | [Linting & Formatting Prettier](./node-18.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 19 | [Pemeriksaan svelte-check](./node-19.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 20 | [Refactoring Bertahap Aman](./node-20.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 21 | [Code Smell Deteksi Dini](./node-21.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 22 | [JSDoc untuk API Publik](./node-22.md) | Bagian inti dari TypeScript & Kualitas Kode |
| 23 | [Audit Kepatuhan Otomatis](./node-23.md) | Bagian inti dari TypeScript & Kualitas Kode |

## Tautan Node Langsung

- [[dandelion/klaster-13/node-01|Strict Mode tsconfig.json (klaster-13)]]
- [Discriminated Unions](./node-02.md)
- [[dandelion/klaster-13/node-03|Type Narrowing & Guards (klaster-13)]]
- [Generics yang Praktis](./node-04.md)
- [[dandelion/klaster-13/node-05|Utility Types Bawaan (klaster-13)]]
- [Inferensi Tipe Otomatis](./node-06.md)
- [[dandelion/klaster-13/node-07|Menghindari Tipe any (klaster-13)]]
- [Validasi Runtime + Tipe](./node-08.md)
- [[dandelion/klaster-13/node-09|Konvensi Penamaan File (klaster-13)]]
- [Modularisasi Fungsi Kecil](./node-10.md)
- [[dandelion/klaster-13/node-11|Early Return & Guard Clause (klaster-13)]]
- [Menghindari Duplikasi Prematur](./node-12.md)
- [[dandelion/klaster-13/node-13|Prinsip KISS & YAGNI (klaster-13)]]
- [Clean Error Messages](./node-14.md)
- [[dandelion/klaster-13/node-15|Exhaustive Switch Check (klaster-13)]]
- [Readonly & Immutability](./node-16.md)
- [[dandelion/klaster-13/node-17|Path Alias $lib Bersih (klaster-13)]]
- [Linting & Formatting Prettier](./node-18.md)
- [[dandelion/klaster-13/node-19|Pemeriksaan svelte-check (klaster-13)]]
- [Refactoring Bertahap Aman](./node-20.md)
- [[dandelion/klaster-13/node-21|Code Smell Deteksi Dini (klaster-13)]]
- [JSDoc untuk API Publik](./node-22.md)
- [[dandelion/klaster-13/node-23|Audit Kepatuhan Otomatis (klaster-13)]]
