import { json } from '@sveltejs/kit'
import { deleteDoc, getDocBySlug, updateDoc } from '$lib/server/docs'
import { validateUpdateDoc } from '$lib/validations/docs'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ params }) => {
  try {
    const doc = await getDocBySlug(params.slug)
    if (!doc) {
      return json(
        {
          success: false,
          statusCode: 404,
          message: 'Dokumen tidak ditemukan',
          data: null
        },
        { status: 404 }
      )
    }

    return json({
      success: true,
      statusCode: 200,
      message: 'Berhasil memuat dokumen',
      data: doc
    })
  } catch (err) {
    return json(
      {
        success: false,
        statusCode: 400,
        message: err instanceof Error ? err.message : 'Slug tidak valid',
        data: null
      },
      { status: 400 }
    )
  }
}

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

  const validation = validateUpdateDoc(body)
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
    const updated = await updateDoc(params.slug, validation.data.content)
    return json({
      success: true,
      statusCode: 200,
      message: 'Dokumen berhasil disimpan',
      data: updated
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan dokumen'
    const status = message.includes('tidak ditemukan') ? 404 : 400
    return json(
      {
        success: false,
        statusCode: status,
        message,
        data: null
      },
      { status }
    )
  }
}

export const DELETE: RequestHandler = async ({ params }) => {
  try {
    await deleteDoc(params.slug)
    return json({
      success: true,
      statusCode: 200,
      message: 'Dokumen berhasil dihapus',
      data: null
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus dokumen'
    const status = message.includes('tidak ditemukan') ? 404 : 400
    return json(
      {
        success: false,
        statusCode: status,
        message,
        data: null
      },
      { status }
    )
  }
}
