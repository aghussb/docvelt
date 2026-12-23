# Rencana Eksekusi Bertahap — `docvelt`

Aplikasi dokumentasi ala **Docus** dengan fitur edit langsung ala **Nuxt UI Editor**, dibangun menggunakan **SvelteKit 3**, **Svelte 5 Runes**, dan **Tailwind CSS v4** (tanpa shadcn), mematuhi penuh aturan boilerplate di `/home/mx/workspace/my/boilerplate-rule/fe-sveltekit/`.

## Referensi Proyek
- **Docus (Default Starter):** https://github.com/nuxt-content/docus/tree/main/.starters/default — acuan struktur dokumentasi, navigasi sidebar, TOC kanan, header, dan tampilan halaman baca.
- **Nuxt UI Editor:** https://github.com/nuxt-ui-templates/editor — acuan pengalaman edit dokumen, toolbar, dan alur penulisan.

## Keputusan Arsitektur
- **Penyimpanan Dokumen:** Folder `content/` di root proyek (file `.md` dengan frontmatter `title`, `description`, `order`), dikelola server-side melalui `node:fs/promises`.
- **Akses Edit:** Terbuka langsung (tanpa autentikasi) untuk penggunaan lokal/pribadi. Di masa depan dapat dibatasi via `src/hooks.server.ts`.
- **Engine Editor:** **CodeMirror 6** (Markdown editor dengan syntax highlighting & line numbers, 100% round-trip aman untuk file `.md`), dimuat via dynamic `import()`.
- **Mode Tampilan Editor:** **Split-Pane** (kiri: editor, kanan: live preview) dengan tombol toggle **Split / Full Editor / Full Preview**.
- **Perilaku Simpan (Save):** Manual Save (tombol Save + shortcut `Ctrl+S`) dengan indikator perubahan belum tersimpan (*dirty state*), disimpan tanpa reload halaman via API + `invalidateAll()`.
- **Syntax Highlighting Code Block:** Rekomendasi **`highlight.js`** (sinkron & ringan, tanpa flicker WASM saat live preview maupun save tanpa reload; mendukung tema light & dark via CSS variables).
- **Pencarian (`Ctrl+K`):** **Pagefind** (`pagefind`) dengan UI modal kustom Tailwind (`Esc` + `onClickOutside` dari `runed`). *(Catatan: index Pagefind dibangun saat build/script index; di dev mode atau pasca-edit dapat disertai re-index / fallback ringan.)*
- **Ekstensi Markdown:** Saat ini **GFM + GitHub-style Callout** (`> [!NOTE]`, `> [!TIP]`, `> [!WARNING]`), dengan arsitektur parser modular agar mudah ditambah custom directive ala Docus (`::alert`, `::code-group`) di tahap berikutnya.
- **Tema:** **Light & Dark Mode** (pengecualian eksplisit yang diminta pengguna atas aturan default light-mode).
- **Validasi & Toast:** `@sinclair/typebox` di `src/lib/validations/` + `svelte-sonner` untuk notifikasi.
- **Ikon:** 100% dari `icones.js.org` di `src/lib/components/icons/<collection>/<PascalCase>.svelte` dengan `class={cn(props.class)}`.
- **Scrollbar:** `simplebar` untuk seluruh area scroll/overflow (tanpa `overflow-auto`/`scroll` native).
- **Keamanan Konten:** Sanitasi setiap `{@html ...}` menggunakan `isomorphic-dompurify`.

---

## Tahap 1 — Setup Dasar & Kepatuhan Boilerplate
- [x] Install paket inti:
  - `tailwindcss`, `@tailwindcss/vite`, `clsx`, `tailwind-merge`
  - `runed`, `simplebar`
  - `@sinclair/typebox`, `svelte-sonner`
  - `prettier`, `prettier-plugin-svelte`
- [x] Konfigurasi `vite.config.ts` dengan `tailwindcss()` dan `sveltekit({ adapter })` (tanpa `svelte.config.js`).
- [x] Buat `.prettierrc` sesuai `04-code-quality.md`.
- [x] Buat `src/app.css` (Tailwind v4 `@import "tailwindcss"`, `@theme`, design tokens light & dark mode, import `simplebar/dist/simplebar.min.css`).
- [x] Buat `src/lib/utils/cn.ts` (`clsx` + `tailwind-merge`).
- [x] Buat `src/lib/components/ui/UIContainer.svelte`.
- [x] Siapkan `Toaster` dari `svelte-sonner`, `<main>`, dan View Transitions (`onNavigate`) di `src/routes/+layout.svelte`.
- [x] Buat `src/routes/+error.svelte` dengan `<meta name="robots" content="noindex, nofollow" />`.
- [x] Verifikasi dengan `npx svelte-kit sync && npx svelte-check`.

---

## Tahap 2 — Backend Konten Lokal (`content/`) & Validasi
- [x] Buat struktur contoh `content/`:
  - `content/index.md`
  - `content/getting-started/index.md`
  - `content/getting-started/installation.md`
- [x] Install parser & sanitasi markdown: `marked` (atau `markdown-it`), `gray-matter`, `isomorphic-dompurify`.
- [x] Buat tipe data di `src/lib/types/docs.ts` (tree sidebar, metadata dokumen, heading TOC).
- [x] Buat validasi TypeBox di `src/lib/validations/docs.ts` (create/update/delete slug, title, content, path traversal guard).
- [x] Buat helper server di `src/lib/server/docs.ts` untuk:
  - Membaca tree folder `content/`
  - Membaca satu file `.md` + parsing frontmatter + ekstrak TOC
  - Menyimpan/membuat/menghapus file `.md` dengan aman (mencegah path traversal)
- [x] Buat API endpoint `src/routes/api/docs/[...slug]/+server.ts` atau Form Actions untuk menyimpan perubahan.

---

## Tahap 3 — Layout & Halaman Baca Dokumentasi (Ala Docus)
- [x] Ambil dan buat komponen ikon yang dibutuhkan di `src/lib/components/icons/` (menu, search, chevron, sun/moon, edit, eye, columns, save, plus, trash, close, dsb.).
- [x] Buat store tema light/dark di `src/lib/stores/theme.svelte.ts` (dengan `reset()` dan sinkronisasi class `.dark` pada `<html>`).
- [x] Buat komponen layout di `src/lib/components/layouts/`:
  - `Header.svelte` (logo, navigasi, tombol search `Ctrl+K`, toggle tema light/dark)
  - `Sidebar.svelte` (pohon navigasi dokumen dari `content/`, dibungkus `simplebar`, tombol tambah halaman baru)
  - `TableOfContents.svelte` (*On this page*, dibungkus `simplebar`)
- [x] Buat halaman:
  - `src/routes/+page.svelte` (landing/home dokumentasi — thin page shell + `<svelte:head>`)
  - `src/routes/docs/[...slug]/+page.server.ts` (`await` data SSR penuh + `error(404)` bila tidak ditemukan)
  - `src/routes/docs/[...slug]/+page.svelte` (thin page shell + `<svelte:head>` SEO)
- [x] Buat komponen section di `src/lib/components/pages/docs/` dengan `<UIContainer>` dan rendering HTML tersanitasi.
- [x] Buat modal Search Command Palette (`Ctrl+K`) di `src/lib/components/modals/search-modal/index.svelte` (`Esc` + `onClickOutside` dari `runed` + transisi halus).

---

## Tahap 4 — Editor Split-Pane (Ala Nuxt UI Editor)
- [x] Buat komponen editor di `src/lib/components/pages/docs/DocEditor.svelte` (dimuat via dynamic `import()`).
- [x] Sediakan 3 mode tampilan dengan tombol toggle:
  - **Split** (editor kiri + live preview kanan)
  - **Full Editor**
  - **Full Preview**
- [x] Toolbar format dasar (heading, bold, italic, code, code block, link, list, quote) dengan ikon dari `icones.js.org` dan styling Tailwind murni.
- [x] Validasi form menggunakan TypeBox (inline error di bawah input) + `useDebounce` / `Debounced` dari `runed`.
- [x] Tombol **Save** dengan state `disabled={pending}`, ikon `motion-safe:animate-spin`, notifikasi `svelte-sonner`, dan `invalidateAll()` setelah berhasil disimpan.
- [x] Bungkus panel editor & preview dengan `simplebar` dan `<svelte:boundary>`.

---

## Tahap 5 — Fitur Manajemen & Poles Akhir
- [x] Tambah halaman baru & hapus halaman dari sidebar (dengan modal konfirmasi `Esc` + backdrop close).
- [x] Pastikan seluruh animasi transisi menghormati `motion-reduce:transition-none`.
- [x] Tambahkan `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` di `src/hooks.server.ts`.
- [ ] Jika folder `/home/mx/workspace/my/boilerplate-rule/fe-sveltekit/` dipindah ke dalam proyek, perbarui path di `AGENTS.md`.
- [x] Jalankan audit penuh dari `04-code-quality.md`:
  - `npx svelte-kit sync && npx svelte-check --tsconfig ./tsconfig.json`
  - `npx prettier --check .`
  - Cek grep pelanggaran `<svg>`, `overflow-*`, `localStorage`, `{@html`, `process.env`, `$app/stores`, dan sintaks Svelte 4.
