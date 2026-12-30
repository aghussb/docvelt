import { flattenDocTree, getCollections, getDocBySlug, getDocTree } from '$lib/server/docs'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ url }) => {
  const origin = url.origin
  const collections = await getCollections()
  const lines: string[] = [
    '# .docvelt',
    '',
    '> Dokumentasi lokal-first berbasis Markdown. File ini merangkum daftar koleksi dan halaman untuk kemudahan pembacaan oleh AI/LLM.',
    '',
    `- Ekspor gabungan semua dokumen (Markdown): ${origin}/api/docs/export-md`,
    ''
  ]

  for (const col of collections) {
    lines.push(`## ${col.title}`)
    if (col.description) lines.push(col.description)
    lines.push(
      `- Ekspor koleksi (Markdown): ${origin}/api/docs/export-md?collection=${encodeURIComponent(col.id)}`
    )
    lines.push(
      `- Ekspor koleksi (Static HTML ZIP): ${origin}/api/collections/${encodeURIComponent(col.id)}/export-html`
    )
    lines.push('')

    const tree = await getDocTree(col.id)
    const files = flattenDocTree(tree).filter((n) => !n.isDirectory)
    for (const node of files) {
      const doc = await getDocBySlug(node.slug)
      const desc = doc?.meta.description?.trim()
      lines.push(`- [${node.title}](${origin}/docs/${node.slug})${desc ? `: ${desc}` : ''}`)
    }
    lines.push('')
  }

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache'
    }
  })
}
