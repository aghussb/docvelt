import { error, redirect } from '@sveltejs/kit'
import { isReadOnlyMode } from '$lib/server/config'
import { getDocBySlug } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

export const prerender = false

export const load: PageServerLoad = async ({ params, depends }) => {
  const slug = params.slug || 'index'
  if (isReadOnlyMode()) {
    redirect(302, slug === 'index' ? '/docs/index' : `/docs/${slug}`)
  }

  depends('app:docs')
  const doc = await getDocBySlug(slug)

  if (!doc) {
    error(404, `Dokumen "${slug}" tidak ditemukan.`)
  }

  return {
    doc
  }
}
