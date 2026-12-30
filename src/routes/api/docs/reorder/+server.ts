import { json } from '@sveltejs/kit'
import { reorderDocs } from '$lib/server/docs'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = async ({ request }) => {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return json(
      { success: false, statusCode: 400, message: 'Payload JSON tidak valid', data: null },
      { status: 400 }
    )
  }

  const record = body as { items?: unknown }
  if (!Array.isArray(record.items) || record.items.length === 0) {
    return json(
      { success: false, statusCode: 400, message: 'Daftar urutan wajib diisi', data: null },
      { status: 400 }
    )
  }

  const items: Array<{ slug: string; order: number }> = []
  for (const entry of record.items) {
    const row = entry as { slug?: unknown; order?: unknown }
    const slug = typeof row.slug === 'string' ? row.slug.trim() : ''
    const order = typeof row.order === 'number' && Number.isFinite(row.order) ? row.order : NaN
    if (!slug || slug.includes('..') || Number.isNaN(order)) {
      return json(
        {
          success: false,
          statusCode: 400,
          message: 'Format item urutan tidak valid',
          data: null
        },
        { status: 400 }
      )
    }
    items.push({ slug, order })
  }

  try {
    const result = await reorderDocs(items)
    return json({
      success: true,
      statusCode: 200,
      message: `${result.updatedCount} dokumen berhasil diurutkan ulang`,
      data: result
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan urutan dokumen'
    return json({ success: false, statusCode: 500, message, data: null }, { status: 500 })
  }
}
