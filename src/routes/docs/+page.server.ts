import { redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { getCollections } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async () => {
  const collections = await getCollections()
  const first = collections[0]
  redirect(302, resolve((first ? first.href : '/') as '/'))
}
