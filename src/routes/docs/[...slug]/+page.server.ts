import { error } from '@sveltejs/kit'
import { flattenDocTree, getBacklinks, getDocBySlug, getDocTree } from '$lib/server/docs'
import type { EntryGenerator, PageServerLoad } from './$types'

export const entries: EntryGenerator = async () => {
  const tree = await getDocTree()
  const flat = flattenDocTree(tree)
  return flat.map((item) => ({ slug: item.slug }))
}

export const load: PageServerLoad = async ({ params, depends, parent }) => {
  depends('app:docs')
  const slug = params.slug || 'docvelt'

  const [doc, parentData] = await Promise.all([getDocBySlug(slug), parent()])
  if (!doc) {
    error(404, `Dokumen "${slug}" tidak ditemukan.`)
  }

  const activeCollection = doc.slug.includes('/') ? doc.slug.split('/')[0] : doc.slug
  const collectionNode = parentData.tree.find((node) => node.slug === activeCollection)
  const collectionTree = collectionNode
    ? collectionNode.children
    : await getDocTree(activeCollection)

  const backlinks = await getBacklinks(doc.slug, parentData.tree)

  const flat = flattenDocTree(collectionTree)
  const currentIndex = flat.findIndex((item) => item.slug === doc.slug)
  const prevDoc = currentIndex > 0 ? flat[currentIndex - 1] : null
  const nextDoc =
    currentIndex >= 0 && currentIndex < flat.length - 1 ? flat[currentIndex + 1] : null

  return {
    doc,
    activeCollection,
    collectionTree,
    backlinks,
    prevDoc,
    nextDoc
  }
}
