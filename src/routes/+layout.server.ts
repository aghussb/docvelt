import { flattenDocTree, getCollections, getDocBySlug, getDocTree } from '$lib/server/docs'
import type { LayoutServerLoad } from './$types'

const TODO_BLOCK_RE = /^::todo(?:\{[^}]*\})?\s*$/m

export const load: LayoutServerLoad = async ({ locals, depends }) => {
  depends('app:docs')
  const [collections, tree] = await Promise.all([getCollections(), getDocTree()])
  const files = flattenDocTree(tree).filter((n) => !n.isDirectory)
  let hasTodos = false
  for (const node of files) {
    const doc = await getDocBySlug(node.slug)
    if (doc && TODO_BLOCK_RE.test(doc.body)) {
      hasTodos = true
      break
    }
  }
  return {
    collections,
    tree,
    hasTodos,
    theme: locals.theme,
    sidebarCollapsed: locals.sidebarCollapsed
  }
}
