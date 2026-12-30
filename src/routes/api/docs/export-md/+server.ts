import { flattenDocTree, getCollections, getDocBySlug, getDocTree } from '$lib/server/docs'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ url }) => {
  const collectionId = url.searchParams.get('collection')?.trim() ?? ''
  if (collectionId && (collectionId.includes('..') || collectionId.includes('/'))) {
    return new Response('ID koleksi tidak valid', { status: 400 })
  }

  const collections = await getCollections()
  const targetCollections = collectionId
    ? collections.filter((c) => c.id === collectionId)
    : collections

  if (collectionId && targetCollections.length === 0) {
    return new Response('Koleksi tidak ditemukan', { status: 404 })
  }

  const chunks: string[] = [
    `# Ekspor Dokumentasi${collectionId ? ` — ${targetCollections[0]?.title ?? collectionId}` : ' — Semua Koleksi'}`,
    '',
    `> Diekspor dari .docvelt pada ${new Date().toISOString().slice(0, 10)}.`,
    ''
  ]

  for (const col of targetCollections) {
    const tree = await getDocTree(col.id)
    const files = flattenDocTree(tree).filter((n) => !n.isDirectory)
    chunks.push(`---`, '', `## Koleksi: ${col.title}`, '')

    for (const node of files) {
      const doc = await getDocBySlug(node.slug)
      if (!doc) continue
      chunks.push(`### ${doc.meta.title} (\`${doc.slug}\`)`, '')
      if (doc.meta.description) {
        chunks.push(`> ${doc.meta.description}`, '')
      }
      chunks.push(doc.body.trim(), '', '---', '')
    }
  }

  const filename = collectionId ? `${collectionId}-export.md` : 'docvelt-all-docs.md'
  return new Response(chunks.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store'
    }
  })
}
