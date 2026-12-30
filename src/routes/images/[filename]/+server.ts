import fs from 'node:fs/promises'
import path from 'node:path'
import { IMAGES_DIR } from '$lib/server/paths'
import type { RequestHandler } from './$types'

const UPLOAD_DIR = IMAGES_DIR

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
}

export const GET: RequestHandler = async ({ params }) => {
  const filename = path.basename(params.filename)
  const ext = path.extname(filename).toLowerCase()
  const contentType = MIME_BY_EXT[ext]

  if (!contentType) {
    return new Response('Unsupported media type', { status: 400 })
  }

  const targetPath = path.resolve(UPLOAD_DIR, filename)
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    return new Response('Forbidden', { status: 403 })
  }

  try {
    const buffer = await fs.readFile(targetPath)
    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
