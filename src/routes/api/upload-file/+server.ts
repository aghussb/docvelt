import { json } from '@sveltejs/kit'
import fs from 'node:fs/promises'
import path from 'node:path'
import { FILES_DIR } from '$lib/server/paths'
import type { RequestHandler } from './$types'

const UPLOAD_DIR = FILES_DIR
const MAX_SIZE_BYTES = 25 * 1024 * 1024

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'csv',
  'json',
  'xml',
  'md',
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
  'sql',
  'yaml',
  'yml',
  'mp3',
  'wav',
  'mp4',
  'webm',
  'svg',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif'
])

function sanitizeBaseName(name: string): string {
  const withoutExt = name.replace(/\.[^.]+$/, '')
  return (
    withoutExt
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'file'
  )
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(/\.0$/, '')} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2).replace(/\.?0+$/, '')} MB`
}

function formatUploadDate(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date)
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
          message: 'File tidak ditemukan',
          data: null
        },
        { status: 400 }
      )
    }

    const rawExt = path.extname(file.name).replace(/^\./, '').toLowerCase()
    if (!rawExt || !ALLOWED_EXTENSIONS.has(rawExt)) {
      return json(
        {
          success: false,
          statusCode: 400,
          message: `Ekstensi file ".${rawExt || '?'}" tidak diizinkan`,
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
          message: 'Ukuran file maksimal 25 MB',
          data: null
        },
        { status: 400 }
      )
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true })
    const safeName = `${Date.now()}-${sanitizeBaseName(file.name)}.${rawExt}`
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

    const displayName = path.basename(file.name).replace(/["\r\n]/g, '')

    return json(
      {
        success: true,
        statusCode: 201,
        message: 'File berhasil diunggah',
        data: {
          url: `/files/${safeName}`,
          filename: safeName,
          name: displayName,
          size: formatBytes(file.size),
          ext: rawExt,
          date: formatUploadDate(new Date())
        }
      },
      { status: 201 }
    )
  } catch (err) {
    return json(
      {
        success: false,
        statusCode: 500,
        message: err instanceof Error ? err.message : 'Gagal mengunggah file',
        data: null
      },
      { status: 500 }
    )
  }
}
