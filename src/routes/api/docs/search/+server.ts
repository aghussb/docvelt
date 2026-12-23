import { json } from '@sveltejs/kit'
import { searchDocs } from '$lib/server/docs'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ url }) => {
  const query = url.searchParams.get('q') ?? ''
  try {
    const results = await searchDocs(query)
    return json({
      success: true,
      statusCode: 200,
      message: 'Berhasil mencari dokumen',
      data: results
    })
  } catch (err) {
    return json(
      {
        success: false,
        statusCode: 500,
        message: err instanceof Error ? err.message : 'Gagal mencari dokumen',
        data: []
      },
      { status: 500 }
    )
  }
}
