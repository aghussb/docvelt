import { isReadOnlyMode } from '$lib/server/config'
import { getCollections, getDocTree } from '$lib/server/docs'
import type { LayoutServerLoad } from './$types'

export const prerender = isReadOnlyMode()

export const load: LayoutServerLoad = async ({ locals, depends }) => {
  depends('app:docs')
  const [collections, tree] = await Promise.all([getCollections(), getDocTree()])
  return {
    collections,
    tree,
    theme: locals.theme,
    sidebarCollapsed: locals.sidebarCollapsed,
    readOnly: isReadOnlyMode()
  }
}
