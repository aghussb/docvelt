import { getDocBySlug } from '$lib/server/docs'
import { convertDocToDocx, sanitizeDocxFilename } from '$lib/server/docx-export'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')?.trim() ?? ''
  if (!slug || slug.includes('..') || slug.startsWith('/')) {
    return new Response('Slug dokumen tidak valid', { status: 400 })
  }

  const doc = await getDocBySlug(slug)
  if (!doc) {
    return new Response('Dokumen tidak ditemukan', { status: 404 })
  }

  try {
    const buffer = await convertDocToDocx(doc)
    const filename = sanitizeDocxFilename(doc.meta.title, doc.slug)

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store'
      }
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengekspor dokumen ke DOCX'
    return new Response(message, { status: 500 })
  }
}
