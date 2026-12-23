<p align="center">
  <img src="static/icons/docvelt-banner.jpg" alt="Banner .docvelt" width="100%" />
</p>

<!-- <p align="center">
  <img src="static/icons/favicon.svg" alt="Logo .dv" width="44" height="44" />
</p> -->

<h1 align="center"><span style="color:#ff3e00">.</span>docvelt</h1>

<p align="center">
  Aplikasi dokumentasi lokal modern &amp; editor Markdown berbasis <strong>SvelteKit 3</strong>, <strong>Svelte 5 Runes</strong>, <strong>CodeMirror 6</strong>, dan <strong>Tailwind CSS v4</strong>.<br />
  Seluruh dokumen disimpan langsung sebagai file <code>.md</code> di dalam folder <code>content/</code>.
</p>

---

## Fitur Utama

- **Multi-Koleksi Dokumentasi Lokal** — kelola banyak subfolder di dalam `content/`, lengkap dengan pindah folder & ubah urutan (`order`) dari sidebar.
- **Editor Split & Live 1:1** — CodeMirror 6 (mode split dengan pembatas *resizable*), mode **Live 1:1** (klik blok untuk edit langsung, drag & drop urutan di desktop), serta toolbar cepat & *Slash Command* (`/`).
- **Template Halaman Baru** — *Kosong*, *Panduan*, *Catatan Rapat*, *Spec API*, *ADR*, dan *Runbook*.
- **Graph & Mind Map (`/graph`)** — visualisasi relasi antar dokumen (wiki-link `[[...]]`, link `.md` relatif, struktur folder) menggunakan **Apache ECharts** dengan animasi *timelapse* ala Obsidian.
- **Diagram & Konten Kaya** — dukungan **Mermaid** (sinkron otomatis dark/light), **DBML** (`@dbml/core` + canvas interaktif *Svelte Flow*), **Excalidraw**, **LaTeX** (KaTeX), `::code-group` dengan ikon `vscode-icons`, tabel horizontal *drag-scroll*, dan **File Tree** interaktif.
- **Lampiran & Pratinjau File** — unggah gambar & file biasa (hingga 25 MB) dengan preview langsung untuk PDF, DOCX, Excel/CSV, PPTX, ZIP (explorer ala Google Drive), video, audio, dan teks/kode.
- **Pencarian Fuzzy & Bookmark** — `Ctrl+K` dengan filter tag, serta **Favorit** & **Terakhir dibuka** berbasis IndexedDB.
- **Kesehatan Docs & Explorer `#Tag`** — halaman `/health` untuk mendeteksi *broken links* & *orphan docs*, serta `/tags` untuk audit tag dan deskripsi.
- **Ekspor Koleksi `.zip`** — unduh satu koleksi penuh beserta aset `/files/` dan `/images/` yang direferensikan.
- **Mode Presentasi & Pintasan Keyboard** — ubah dokumen menjadi slide (`---`) dan tekan `?` untuk melihat daftar shortcut.
- **Responsif Desktop & Mobile** — *bottom bar* seragam di mobile untuk `/docs`, `/graph`, `/edit`, `MediaLightbox`, `DBML`, dan `Excalidraw`.

---

## Struktur Direktori

```text
.
├── content/                  # Koleksi dokumen Markdown lokal (di-gitignore)
├── static/
│   ├── files/                # File lampiran unggahan (di-gitignore)
│   ├── images/               # Gambar unggahan (di-gitignore)
│   └── icons/                # Favicon .dv & banner README (ikut terlacak)
├── src/
│   ├── lib/
│   │   ├── api/              # Helper fetch client
│   │   ├── components/       # UI, layout, modal, dan komponen halaman
│   │   ├── server/           # Pembaca/penulis file lokal, cache, graph, health
│   │   ├── stores/           # Svelte 5 Runes stores (tema, UI, bookmark)
│   │   ├── utils/            # Markdown, DBML, Mermaid, Excalidraw, fuzzy, template
│   │   └── validations/      # Skema validasi TypeBox
│   └── routes/               # /, /docs/[...slug], /edit/[...slug], /graph, /health, /tags, /raw, /api
├── Dockerfile
├── docker-compose.yml
└── vitest.config.ts
```

---

## Menjalankan Secara Lokal

### Prasyarat
- **Node.js 22+** dan **npm**

### Instalasi & Pengembangan

```bash
# Install dependensi
npm install

# Jalankan server development
npm run dev

# Cek tipe TypeScript/Svelte & jalankan seluruh unit + compiler test
npm run test:check

# Build produksi
npm run build

# Jalankan hasil build produksi
npm run start
```

| Script | Keterangan |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Vite |
| `npm run check` | Sinkronisasi SvelteKit + `svelte-check` |
| `npm test` | Menjalankan suite Vitest (`fuzzy` + sanity check `svelte/compiler`) |
| `npm run test:check` | Gabungan `npm run check` + `vitest run` |
| `npm run build` | Build produksi dengan `@sveltejs/adapter-node` |
| `npm run build:search` | Build produksi + indeks pencarian statis Pagefind |

---

## Menjalankan dengan Docker (Best Practice)

`Dockerfile` menggunakan **multi-stage build** (`node:22-alpine`), dependency produksi saja (`npm prune --omit=dev`), user non-root (`node`), dan `HEALTHCHECK` bawaan.

### Menggunakan Docker Compose

```bash
# Build dan jalankan di background
docker compose up -d --build

# Lihat log
docker compose logs -f docvelt

# Hentikan container
docker compose down
```

Secara default aplikasi berjalan di `http://localhost:3479`. Untuk mengganti port atau origin (misalnya di belakang reverse proxy):

```bash
DOCVELT_PORT=8080 DOCVELT_ORIGIN=https://docs.domainmu.com docker compose up -d --build
```

### Volume Persisten & Label Dozzle

`docker-compose.yml` sudah memetakan folder lokal agar dokumen & unggahan tetap aman meski container dibuat ulang:

- `./content:/app/content`
- `./static/files:/app/static/files`
- `./static/images:/app/static/images`

Serta dilengkapi label **Dozzle**:

```yaml
labels:
  - 'dev.dozzle.url=http://localhost:${DOCVELT_PORT:-3479}'
```

### Menggunakan `docker build` / `docker run` Langsung

```bash
docker build -t docvelt:latest .

docker run -d \
  --name docvelt \
  -p 3479:3479 \
  -e ORIGIN=http://localhost:3479 \
  -v "$(pwd)/content:/app/content" \
  -v "$(pwd)/static/files:/app/static/files" \
  -v "$(pwd)/static/images:/app/static/images" \
  --label "dev.dozzle.url=http://localhost:3479" \
  docvelt:latest
```

---

## Sintaks Markdown Khusus

- **Wiki-link:** `[[slug-halaman]]` atau `[[koleksi/slug|Label Kustom]]`
- **Callout GitHub-style:**
  ```markdown
  > [!NOTE]
  > Tulis catatan di sini.
  ```
- **Code Group (dengan ikon bahasa):**
  ````markdown
  ::code-group
  ```ts [app.ts]
  console.log('halo')
  ```
  ```py [app.py]
  print('halo')
  ```
  ::
  ````
- **Kartu File Unduhan & Preview:**
  ```markdown
  ::file{url="/files/contoh.pdf" name="contoh.pdf" size="120 KB" date="2026-12-23"}
  ```
- **Diagram:** fenced code block `mermaid`, `dbml`, atau `excalidraw`.
- **Slide Presentasi:** pisahkan slide menggunakan `---`.

---

## Lisensi

Proyek ini dibuat untuk kebutuhan dokumentasi lokal pribadi maupun tim.
