import { json } from '@sveltejs/kit'
import fs from 'node:fs/promises'
import path from 'node:path'
import { IMAGES_DIR } from '$lib/server/paths'
import type { RequestHandler } from './$types'

const UPLOAD_DIR = IMAGES_DIR
const MAX_SIZE_BYTES = 5 * 1024 * 1024

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif'
}

function sanitizeBaseName(name: string): string {
  const withoutExt = name.replace(/\.[^.]+$/, '')
  return (
    withoutExt
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'image'
  )
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return json(
        {
          success: false,
          statusCode: 400,
          message: 'File gambar tidak ditemukan',
          data: null
        },
        { status: 400 }
      )
    }

    const ext = ALLOWED_MIME_EXT[file.type]
    if (!ext) {
      return json(
        {
          success: false,
          statusCode: 400,
          message: 'Format gambar harus PNG, JPEG, WEBP, atau GIF',
          data: null
        },
        { status: 400 }
      )
    }

    if (file.size > MAX_SIZE_BYTES) {
      return json(
        {
          success: false,
          statusCode: 400,
          message: 'Ukuran gambar maksimal 5 MB',
          data: null
        },
        { status: 400 }
      )
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true })
    const safeName = `${Date.now()}-${sanitizeBaseName(file.name)}.${ext}`
    const targetPath = path.resolve(UPLOAD_DIR, safeName)

    if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
      return json(
        {
          success: false,
          statusCode: 400,
          message: 'Nama file tidak valid',
          data: null
        },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    await fs.writeFile(targetPath, buffer)

    return json(
      {
        success: true,
        statusCode: 201,
        message: 'Gambar berhasil diunggah',
        data: {
          url: `/images/${safeName}`,
          filename: safeName
        }
      },
      { status: 201 }
    )
  } catch (err) {
    return json(
      {
        success: false,
        statusCode: 500,
        message: err instanceof Error ? err.message : 'Gagal mengunggah gambar',
        data: null
      },
      { status: 500 }
    )
  }
}
