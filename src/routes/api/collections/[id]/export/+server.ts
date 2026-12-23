import fs from 'node:fs/promises'
import path from 'node:path'
import JSZip from 'jszip'
import { collectCollectionFilesForZip } from '$lib/server/docs'
import type { RequestHandler } from './$types'

const STATIC_ROOT = path.resolve(process.cwd(), 'static')

export const GET: RequestHandler = async ({ params }) => {
  const collectionId = params.id?.trim() ?? ''
  if (!collectionId || collectionId.includes('..') || collectionId.includes('/')) {
    return new Response('ID koleksi tidak valid', { status: 400 })
  }

  try {
    const { mdFiles, assetPaths } = await collectCollectionFilesForZip(collectionId)
    const zip = new JSZip()

    for (const file of mdFiles) {
      zip.file(file.zipPath, file.content)
    }

    for (const assetUrl of assetPaths) {
      const rel = assetUrl.replace(/^\/+/, '')
      const resolved = path.resolve(STATIC_ROOT, rel)
      if (!resolved.startsWith(STATIC_ROOT + path.sep)) continue
      try {
        const buf = await fs.readFile(resolved)
        zip.file(`assets/${rel}`, buf)
      } catch {
        // Ignore missing optional assets so export still succeeds
      }
    }

    const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
    const body = Buffer.from(zipBytes)

    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${collectionId}.zip"`,
        'Cache-Control': 'no-store'
      }
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengekspor koleksi'
    return new Response(message, { status: 404 })
  }
}
