import { json } from '@sveltejs/kit'
import { createCollection, getCollections } from '$lib/server/docs'
import { validateCreateCollection } from '$lib/validations/docs'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async () => {
  try {
    const collections = await getCollections()
    return json({
      success: true,
      statusCode: 200,
      message: 'Berhasil memuat daftar koleksi',
      data: collections
    })
  } catch (err) {
    return json(
      {
        success: false,
        statusCode: 500,
        message: err instanceof Error ? err.message : 'Gagal memuat koleksi',
        data: []
      },
      { status: 500 }
    )
  }
}

export const POST: RequestHandler = async ({ request }) => {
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

  const validation = validateCreateCollection(body)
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
    const col = await createCollection(validation.data)
    return json(
      {
        success: true,
        statusCode: 201,
        message: 'Koleksi berhasil dibuat',
        data: col
      },
      { status: 201 }
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat koleksi'
    return json(
      {
        success: false,
        statusCode: message.includes('sudah ada') ? 409 : 400,
        message,
        data: { errors: { id: message } }
      },
      { status: message.includes('sudah ada') ? 409 : 400 }
    )
  }
}
