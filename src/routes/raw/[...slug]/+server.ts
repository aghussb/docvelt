import { error } from '@sveltejs/kit'
import { getDocBySlug } from '$lib/server/docs'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ params }) => {
  const slug = params.slug || ''
  if (!slug) {
    error(400, 'Slug tidak valid')
  }

  const doc = await getDocBySlug(slug)
  if (!doc) {
    error(404, `Dokumen "${slug}" tidak ditemukan`)
  }

  return new Response(doc.raw, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache'
    }
  })
}
