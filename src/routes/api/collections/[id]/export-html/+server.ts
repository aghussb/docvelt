import fs from 'node:fs/promises'
import path from 'node:path'
import JSZip from 'jszip'
import {
  collectCollectionFilesForZip,
  flattenDocTree,
  getCollections,
  getDocBySlug,
  getDocTree
} from '$lib/server/docs'
import { FILES_DIR, IMAGES_DIR } from '$lib/server/paths'
import type { RequestHandler } from './$types'

function resolveAssetPath(assetUrl: string): string | null {
  const rel = assetUrl.replace(/^\/+/, '')
  if (rel.startsWith('images/')) {
    const resolved = path.resolve(IMAGES_DIR, rel.slice('images/'.length))
    return resolved.startsWith(IMAGES_DIR + path.sep) ? resolved : null
  }
  if (rel.startsWith('files/')) {
    const resolved = path.resolve(FILES_DIR, rel.slice('files/'.length))
    return resolved.startsWith(FILES_DIR + path.sep) ? resolved : null
  }
  return null
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildHtmlPage(
  title: string,
  bodyHtml: string,
  navItems: Array<{ href: string; label: string; active: boolean }>,
  siteTitle: string,
  depthPrefix: string
): string {
  const navLinks = navItems
    .map(
      (n) =>
        `<a href="${depthPrefix}${n.href}" class="${n.active ? 'active' : ''}">${escapeHtml(n.label)}</a>`
    )
    .join('\n')

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — ${escapeHtml(siteTitle)}</title>
  <style>
    :root { color-scheme: dark light; --bg:#0f1115; --panel:#161920; --fg:#f4f4f5; --muted:#a1a1aa; --border:#27272a; --accent:#f97316; }
    @media (prefers-color-scheme: light) { :root { --bg:#fafafa; --panel:#ffffff; --fg:#18181b; --muted:#52525b; --border:#e4e4e7; --accent:#ea580c; } }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:var(--bg); color:var(--fg); display:flex; min-height:100vh; }
    aside { width:260px; flex-shrink:0; border-right:1px solid var(--border); background:var(--panel); padding:1.25rem; position:sticky; top:0; height:100vh; overflow:auto; }
    aside h2 { margin:0 0 1rem; font-size:1rem; }
    aside nav { display:flex; flex-direction:column; gap:.25rem; }
    aside a { color:var(--muted); text-decoration:none; font-size:.875rem; padding:.4rem .6rem; border-radius:.5rem; }
    aside a:hover { background:rgba(128,128,128,.12); color:var(--fg); }
    aside a.active { background:rgba(249,115,22,.14); color:var(--accent); font-weight:600; }
    main { flex:1; max-width:860px; padding:2rem 2.5rem; line-height:1.7; }
    pre { background:var(--panel); border:1px solid var(--border); border-radius:.6rem; padding:1rem; overflow:auto; }
    code { font-family: ui-monospace, SFMono-Regular, monospace; font-size:.85em; }
    a { color:var(--accent); }
    table { width:100%; border-collapse:collapse; margin:1rem 0; }
    th, td { border:1px solid var(--border); padding:.5rem .75rem; text-align:left; }
    img, video { max-width:100%; border-radius:.5rem; }
    @media (max-width: 768px) { body { flex-direction:column; } aside { width:100%; height:auto; position:static; border-right:0; border-bottom:1px solid var(--border); } main { padding:1.25rem; } }
  </style>
</head>
<body>
  <aside>
    <h2>${escapeHtml(siteTitle)}</h2>
    <nav>${navLinks}</nav>
  </aside>
  <main>${bodyHtml}</main>
</body>
</html>`
}

export const GET: RequestHandler = async ({ params }) => {
  const collectionId = params.id?.trim() ?? ''
  if (!collectionId || collectionId.includes('..') || collectionId.includes('/')) {
    return new Response('ID koleksi tidak valid', { status: 400 })
  }

  const collections = await getCollections()
  const col = collections.find((c) => c.id === collectionId)
  if (!col) {
    return new Response('Koleksi tidak ditemukan', { status: 404 })
  }

  try {
    const tree = await getDocTree(collectionId)
    const files = flattenDocTree(tree).filter((n) => !n.isDirectory)
    const { assetPaths } = await collectCollectionFilesForZip(collectionId)
    const zip = new JSZip()

    const nav = files.map((f) => {
      const safe = f.slug.replace(/[^a-zA-Z0-9/_-]/g, '_')
      return { slug: f.slug, title: f.title, href: `pages/${safe}.html` }
    })

    for (const entry of nav) {
      const doc = await getDocBySlug(entry.slug)
      if (!doc) continue
      const depth = entry.href.split('/').length - 1
      const depthPrefix = '../'.repeat(depth)
      const rewrittenHtml = doc.html
        .replace(/src="\/(images|files)\//g, `src="${depthPrefix}assets/$1/`)
        .replace(/href="\/(images|files)\//g, `href="${depthPrefix}assets/$1/`)
      const pageHtml = buildHtmlPage(
        doc.meta.title,
        rewrittenHtml,
        nav.map((n) => ({ href: n.href, label: n.title, active: n.slug === entry.slug })),
        col.title,
        depthPrefix
      )
      zip.file(entry.href, pageHtml)
    }

    const indexBody =
      `<h1>${escapeHtml(col.title)}</h1>` +
      (col.description ? `<p>${escapeHtml(col.description)}</p>` : '') +
      `<ul>${nav.map((n) => `<li><a href="${n.href}">${escapeHtml(n.title)}</a></li>`).join('')}</ul>`
    zip.file(
      'index.html',
      buildHtmlPage(
        col.title,
        indexBody,
        nav.map((n) => ({ href: n.href, label: n.title, active: false })),
        col.title,
        ''
      )
    )

    for (const assetUrl of assetPaths) {
      const rel = assetUrl.replace(/^\/+/, '')
      const resolved = resolveAssetPath(assetUrl)
      if (!resolved) continue
      try {
        const buf = await fs.readFile(resolved)
        zip.file(`assets/${rel}`, buf)
      } catch {
        // Skip missing optional asset
      }
    }

    const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
    return new Response(Buffer.from(zipBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${collectionId}-static-html.zip"`,
        'Cache-Control': 'no-store'
      }
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengekspor HTML statis'
    return new Response(message, { status: 500 })
  }
}
