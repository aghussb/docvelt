export interface DocTemplate {
  id: string
  label: string
  description: string
  buildContent: (title: string) => string
}

export const DOC_TEMPLATES: DocTemplate[] = [
  {
    id: 'blank',
    label: 'Kosong',
    description: 'Mulai dari halaman bersih',
    buildContent: (title) => `# ${title}\n\nTulis isi dokumentasi di sini.\n`
  },
  {
    id: 'guide',
    label: 'Panduan',
    description: 'Tutorial langkah demi langkah',
    buildContent: (title) => `# ${title}

Ringkasan singkat tujuan panduan ini.

## Prasyarat

- Node.js / runtime terbaru
- Akses ke repositori proyek

## Langkah-langkah

1. **Persiapan** — jelaskan langkah awal.
2. **Konfigurasi** — tambahkan contoh kode atau perintah:

\`\`\`bash
npm run dev
\`\`\`

3. **Verifikasi** — pastikan hasil sesuai harapan.

> [!TIP]
> Gunakan bagian ini untuk catatan atau jalan pintas berguna.
`
  },
  {
    id: 'meeting',
    label: 'Catatan Rapat',
    description: 'Agenda, keputusan & tindak lanjut',
    buildContent: (title) => `# ${title}

- **Tanggal:** ${new Date().toISOString().slice(0, 10)}
- **Peserta:** @nama1, @nama2

## Agenda

- Topik 1
- Topik 2

## Ringkasan Diskusi

Catat poin-poin penting di sini.

## Keputusan

- [ ] Keputusan utama pertama

## Tindak Lanjut (Action Items)

| Tugas | PIC | Target |
| :--- | :--- | :--- |
| Tindak lanjut 1 | @nama | - |
`
  },
  {
    id: 'api-spec',
    label: 'Spec API',
    description: 'Endpoint, payload & respons',
    buildContent: (title) => `# ${title}

Deskripsi singkat fungsi endpoint atau modul API.

## Endpoint

\`POST /api/v1/resource\`

## Request Body

\`\`\`json
{
  "name": "contoh",
  "active": true
}
\`\`\`

## Response

### 200 OK

\`\`\`json
{
  "success": true,
  "data": {}
}
\`\`\`

### Kode Error

| Status | Keterangan |
| :--- | :--- |
| \`400\` | Validasi payload gagal |
| \`401\` | Tidak terautentikasi |
| \`404\` | Data tidak ditemukan |
`
  },
  {
    id: 'adr',
    label: 'ADR',
    description: 'Architecture Decision Record',
    buildContent: (title) => `# ${title}

- **Status:** Draft
- **Tanggal:** ${new Date().toISOString().slice(0, 10)}

## Konteks

Masalah atau kebutuhan teknis yang melatarbelakangi keputusan ini.

## Keputusan

Pendekatan yang dipilih beserta alasan utamanya.

## Alternatif yang Dipertimbangkan

- **Opsi A:** kelebihan & kekurangan singkat.
- **Opsi B:** kelebihan & kekurangan singkat.

## Konsekuensi

Dampak positif, trade-off, dan risiko yang perlu dipantau.
`
  },
  {
    id: 'runbook',
    label: 'Runbook',
    description: 'SOP operasional & troubleshooting',
    buildContent: (title) => `# ${title}

Panduan penanganan insiden atau prosedur operasional standar.

## Gejala / Pemicu

- Jelaskan tanda masalah yang terlihat.

## Pemeriksaan Awal

\`\`\`bash
# Cek status layanan / log
npm run check
\`\`\`

## Langkah Pemulihan

1. Identifikasi penyebab utama.
2. Terapkan mitigasi.
3. Konfirmasi layanan kembali normal.

> [!WARNING]
> Pastikan backup tersedia sebelum menjalankan perintah yang mengubah data.
`
  }
]
