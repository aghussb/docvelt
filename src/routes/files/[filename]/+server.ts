import fs from 'node:fs/promises'
import path from 'node:path'
import type { RequestHandler } from './$types'

const UPLOAD_DIR = path.resolve(process.cwd(), 'static', 'files')

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
  '.sql': 'text/plain; charset=utf-8',
  '.yaml': 'text/plain; charset=utf-8',
  '.yml': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
}

export const GET: RequestHandler = async ({ params, url }) => {
  const filename = path.basename(params.filename)
  const ext = path.extname(filename).toLowerCase()
  const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream'
  const isInline = url.searchParams.get('inline') === '1'

  const targetPath = path.resolve(UPLOAD_DIR, filename)
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    return new Response('Forbidden', { status: 403 })
  }

  try {
    const buffer = await fs.readFile(targetPath)
    const safeDownloadName = filename.replace(/["\r\n]/g, '')
    const disposition = isInline ? 'inline' : 'attachment'
    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `${disposition}; filename="${safeDownloadName}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
