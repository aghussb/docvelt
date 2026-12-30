import fs from 'node:fs/promises'
import path from 'node:path'
import JSZip from 'jszip'
import { collectCollectionFilesForZip } from '$lib/server/docs'
import { FILES_DIR, IMAGES_DIR } from '$lib/server/paths'
import type { RequestHandler } from './$types'

function resolveAssetPath(assetUrl: string): string | null {
  const rel = assetUrl.replace(/^\/+/, '')
  if (rel.startsWith('images/')) {
    const resolved = path.resolve(IMAGES_DIR, rel.slice('images/'.length))
    return resolved.startsWith(IMAGES_DIR + path.sep) ? resolved : null
  }
  if (rel.startsWith('files/')) {
    const resolved = path.resolve(FILES_DIR, rel.slice('files/'.length))
    return resolved.startsWith(FILES_DIR + path.sep) ? resolved : null
  }
  return null
}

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
      const resolved = resolveAssetPath(assetUrl)
      if (!resolved) continue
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
