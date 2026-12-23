import { getDocsHealth } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async () => {
  const report = await getDocsHealth()
  return { report }
}
