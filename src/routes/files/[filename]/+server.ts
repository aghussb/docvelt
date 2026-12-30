import fs from 'node:fs/promises'
import path from 'node:path'
import { FILES_DIR } from '$lib/server/paths'
import type { RequestHandler } from './$types'

const UPLOAD_DIR = FILES_DIR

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
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.ogv': 'video/ogg',
  '.webm': 'video/webm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
}

export const GET: RequestHandler = async ({ params, url, request }) => {
  const filename = path.basename(params.filename)
  const ext = path.extname(filename).toLowerCase()
  const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream'
  const isInline = url.searchParams.get('inline') === '1'

  const targetPath = path.resolve(UPLOAD_DIR, filename)
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    return new Response('Forbidden', { status: 403 })
  }

  try {
    const stat = await fs.stat(targetPath)
    const etag = `"${stat.size}-${Math.trunc(stat.mtimeMs)}"`
    const buffer = await fs.readFile(targetPath)
    const totalSize = buffer.byteLength
    const safeDownloadName = filename.replace(/["\r\n]/g, '')
    const disposition = isInline ? 'inline' : 'attachment'
    const baseHeaders: Record<string, string> = {
      'Content-Type': contentType,
      'Content-Disposition': `${disposition}; filename="${safeDownloadName}"`,
      'Accept-Ranges': 'bytes',
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache'
    }

    const rangeHeader = request.headers.get('range')
    if (!rangeHeader && request.headers.get('if-none-match') === etag) {
      return new Response(null, { status: 304, headers: baseHeaders })
    }
    if (rangeHeader && totalSize > 0) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
      if (match) {
        const start = match[1] ? Number.parseInt(match[1], 10) : 0
        const end = match[2] ? Number.parseInt(match[2], 10) : totalSize - 1
        if (
          Number.isNaN(start) ||
          Number.isNaN(end) ||
          start < 0 ||
          end >= totalSize ||
          start > end
        ) {
          return new Response(null, {
            status: 416,
            headers: {
              'Content-Range': `bytes */${totalSize}`,
              'Accept-Ranges': 'bytes'
            }
          })
        }
        const chunk = buffer.subarray(start, end + 1)
        return new Response(chunk, {
          status: 206,
          headers: {
            ...baseHeaders,
            'Content-Range': `bytes ${start}-${end}/${totalSize}`,
            'Content-Length': String(chunk.byteLength)
          }
        })
      }
    }

    return new Response(buffer, {
      status: 200,
      headers: {
        ...baseHeaders,
        'Content-Length': String(totalSize)
      }
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
