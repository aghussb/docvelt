import { json } from '@sveltejs/kit'
import { createDoc, getDocTree } from '$lib/server/docs'
import { validateCreateDoc } from '$lib/validations/docs'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async () => {
  try {
    const tree = await getDocTree()
    return json({
      success: true,
      statusCode: 200,
      message: 'Berhasil memuat daftar dokumen',
      data: tree
    })
  } catch (err) {
    return json(
      {
        success: false,
        statusCode: 500,
        message: err instanceof Error ? err.message : 'Gagal memuat daftar dokumen',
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

  const validation = validateCreateDoc(body)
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
    const doc = await createDoc(validation.data)
    return json(
      {
        success: true,
        statusCode: 201,
        message: 'Halaman berhasil dibuat',
        data: doc
      },
      { status: 201 }
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat halaman'
    const status = message.includes('sudah ada') ? 409 : 400
    return json(
      {
        success: false,
        statusCode: status,
        message,
        data: { errors: { slug: message } }
      },
      { status }
    )
  }
}
