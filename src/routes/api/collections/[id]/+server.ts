import { json } from '@sveltejs/kit'
import { deleteCollection, renameCollection } from '$lib/server/docs'
import { validateRenameCollection } from '$lib/validations/docs'
import type { RequestHandler } from './$types'

export const PUT: RequestHandler = async ({ params, request }) => {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return json(
      {
        success: false,
        statusCode: 400,
        message: 'Payload JSON tidak valid',
        data: { errors: { form: 'Payload JSON tidak valid' } }
      },
      { status: 400 }
    )
  }

  const validation = validateRenameCollection(body)
  if (!validation.valid || !validation.data) {
    return json(
      {
        success: false,
        statusCode: 400,
        message: 'Validasi gagal',
        data: { errors: validation.errors }
      },
      { status: 400 }
    )
  }

  try {
    const updated = await renameCollection(params.id, validation.data)
    return json({
      success: true,
      statusCode: 200,
      message: 'Koleksi berhasil diperbarui',
      data: updated
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memperbarui koleksi'
    return json(
      {
        success: false,
        statusCode: message.includes('sudah ada') ? 409 : 400,
        message,
        data: { errors: { newId: message } }
      },
      { status: message.includes('sudah ada') ? 409 : 400 }
    )
  }
}

export const DELETE: RequestHandler = async ({ params }) => {
  try {
    await deleteCollection(params.id)
    return json({
      success: true,
      statusCode: 200,
      message: 'Koleksi berhasil dihapus',
      data: null
    })
  } catch (err) {
    return json(
      {
        success: false,
        statusCode: 400,
        message: err instanceof Error ? err.message : 'Gagal menghapus koleksi',
        data: null
      },
      { status: 400 }
    )
  }
}
