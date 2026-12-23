# Aturan Proyek (Boilerplate SvelteKit 3)

Selalu ikuti seluruh aturan di `/home/mx/workspace/my/boilerplate-rule/fe-sveltekit/` (`README.md` dan `01`–`05`) sebelum membuat atau mengubah kode, serta jalankan audit di `04-code-quality.md` sebelum selesai. Jika bekerja di proyek existing/legacy, terapkan secara non-invasive & bertahap (dilarang mass refactoring).

## Prioritas Aturan
- **Rule Precedence:** `Aturan Boilerplate (/home/mx/workspace/my/boilerplate-rule/fe-sveltekit/) > Permintaan Spesifik Proyek` (kecuali pengguna secara eksplisit meminta pengecualian aturan tertentu).
- Jangan mengubah atau menambahkan aturan spesifik proyek ini ke dalam direktori `/home/mx/workspace/my/boilerplate-rule/fe-sveltekit/`.

## Peta Dokumen Referensi
- [README.md](file:///home/mx/workspace/my/boilerplate-rule/fe-sveltekit/README.md) — Ringkasan, tech stack standar, matriks kondisi, dan template `vite.config.ts`.
- [01-project-structure.md](file:///home/mx/workspace/my/boilerplate-rule/fe-sveltekit/01-project-structure.md) — Struktur direktori SvelteKit 3, *create-on-demand*, `UI*.svelte`, `icons/`, `svg/`, dan `$lib/utils/cn.ts`.
- [02-data-fetching-state.md](file:///home/mx/workspace/my/boilerplate-rule/fe-sveltekit/02-data-fetching-state.md) — Pola `load`, Form Actions, `$app/state`, Runes (`.svelte.ts`), cache invalidation, dan `$env`.
- [03-routing-seo-ui.md](file:///home/mx/workspace/my/boilerplate-rule/fe-sveltekit/03-routing-seo-ui.md) — Routing, SEO di `+page.svelte`, Tailwind CSS v4, `simplebar`, modal, animasi, dan View Transitions.
- [04-code-quality.md](file:///home/mx/workspace/my/boilerplate-rule/fe-sveltekit/04-code-quality.md) — Prettier, `svelte-check`, KISS/YAGNI, ringkasan `MUST`/`NEVER`, dan skrip audit kepatuhan.
- [05-security-performance.md](file:///home/mx/workspace/my/boilerplate-rule/fe-sveltekit/05-security-performance.md) — Keamanan (`$env/*/private`, validasi, sanitasi `{@html}`, security headers) dan performa.
