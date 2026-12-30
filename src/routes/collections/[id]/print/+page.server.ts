import { error } from '@sveltejs/kit'
import { flattenDocTree, getCollections, getDocBySlug, getDocTree } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ params }) => {
  const collectionId = params.id?.trim() ?? ''
  if (!collectionId || collectionId.includes('..') || collectionId.includes('/')) {
    error(400, 'ID koleksi tidak valid')
  }

  const collections = await getCollections()
  const collection = collections.find((c) => c.id === collectionId)
  if (!collection) {
    error(404, 'Koleksi tidak ditemukan')
  }

  const tree = await getDocTree(collectionId)
  const files = flattenDocTree(tree).filter((n) => !n.isDirectory)
  const docs = []
  for (const node of files) {
    const doc = await getDocBySlug(node.slug)
    if (doc) {
      docs.push({
        slug: doc.slug,
        title: doc.meta.title,
        description: doc.meta.description,
        html: doc.html
      })
    }
  }

  return {
    collection,
    docs,
    printedAt: new Date().toISOString().slice(0, 10)
  }
}
