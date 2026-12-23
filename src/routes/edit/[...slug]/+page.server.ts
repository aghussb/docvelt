import { error } from '@sveltejs/kit'
import { getDocBySlug } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ params, depends }) => {
  depends('app:docs')
  const slug = params.slug || 'index'
  const doc = await getDocBySlug(slug)

  if (!doc) {
    error(404, `Dokumen "${slug}" tidak ditemukan.`)
  }

  return {
    doc
  }
}
