import { json } from '@sveltejs/kit'
import { moveDoc } from '$lib/server/docs'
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

  const record = body as { oldSlug?: unknown; newSlug?: unknown; order?: unknown }
  const oldSlug = typeof record.oldSlug === 'string' ? record.oldSlug.trim() : ''
  const newSlug = typeof record.newSlug === 'string' ? record.newSlug.trim() : ''
  const order =
    typeof record.order === 'number' && Number.isFinite(record.order) ? record.order : undefined

  if (!oldSlug || !newSlug || oldSlug.includes('..') || newSlug.includes('..')) {
    return json(
      {
        success: false,
        statusCode: 400,
        message: 'Slug asal dan tujuan wajib valid tanpa ".."',
        data: null
      },
      { status: 400 }
    )
  }

  try {
    const moved = await moveDoc({ oldSlug, newSlug, order })
    return json({
      success: true,
      statusCode: 200,
      message: 'Dokumen berhasil diperbarui',
      data: moved
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memindahkan dokumen'
    const status = message.includes('Sudah ada') ? 409 : 400
    return json({ success: false, statusCode: status, message, data: null }, { status })
  }
}
