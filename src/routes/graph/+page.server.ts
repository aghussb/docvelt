import { getGraphData } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ parent, depends }) => {
  depends('app:docs')
  const { collections, tree } = await parent()
  const graph = await getGraphData(collections, tree)
  return { graph }
}
