import { getTagsExplorerData } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async () => {
  const tagsData = await getTagsExplorerData()
  return { tagsData }
}
