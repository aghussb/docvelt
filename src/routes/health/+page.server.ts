import fs from 'node:fs/promises'
import path from 'node:path'
import { flattenDocTree, getDocBySlug, getDocTree, getDocsHealth } from '$lib/server/docs'
import { CONTENT_DIR, FILES_DIR, IMAGES_DIR } from '$lib/server/paths'
import type { PageServerLoad } from './$types'

export interface RcloneSyncStatus {
  configured: boolean
  status: 'ok' | 'error' | 'waiting' | 'unconfigured'
  mode?: string
  remote?: string
  lastSync?: string
  lastAttempt?: string
  interval?: number
}

async function readRcloneStatus(): Promise<RcloneSyncStatus> {
  const statusFile = path.join(CONTENT_DIR, '.rclone-status.json')
  try {
    const raw = await fs.readFile(statusFile, 'utf8')
    const parsed = JSON.parse(raw) as Partial<RcloneSyncStatus>
    return {
      configured: true,
      status: parsed.status === 'ok' ? 'ok' : parsed.status === 'error' ? 'error' : 'waiting',
      mode: parsed.mode,
      remote: parsed.remote,
      lastSync: parsed.lastSync,
      lastAttempt: parsed.lastAttempt,
      interval: parsed.interval
    }
  } catch {
    // Check whether rclone.conf exists locally in the project root
    try {
      await fs.access(path.resolve(process.cwd(), 'rclone', 'rclone.conf'))
      return { configured: true, status: 'waiting' }
    } catch {
      return { configured: false, status: 'unconfigured' }
    }
  }
}

export interface OrphanAsset {
  kind: 'image' | 'file'
  name: string
  url: string
  sizeBytes: number
}

async function scanOrphanAssets(): Promise<OrphanAsset[]> {
  const tree = await getDocTree()
  const files = flattenDocTree(tree).filter((n) => !n.isDirectory)
  const combinedRawParts: string[] = []
  for (const node of files) {
    const doc = await getDocBySlug(node.slug)
    if (doc) combinedRawParts.push(doc.raw)
  }
  const haystack = combinedRawParts.join('\n')

  const orphans: OrphanAsset[] = []
  const targets: Array<{ kind: 'image' | 'file'; dir: string; prefix: string }> = [
    { kind: 'image', dir: IMAGES_DIR, prefix: '/images/' },
    { kind: 'file', dir: FILES_DIR, prefix: '/files/' }
  ]

  for (const t of targets) {
    try {
      const entries = await fs.readdir(t.dir, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isFile() || entry.name.startsWith('.')) continue
        const url = `${t.prefix}${entry.name}`
        if (haystack.includes(entry.name) || haystack.includes(url)) continue
        try {
          const stat = await fs.stat(path.join(t.dir, entry.name))
          orphans.push({ kind: t.kind, name: entry.name, url, sizeBytes: stat.size })
        } catch {
          orphans.push({ kind: t.kind, name: entry.name, url, sizeBytes: 0 })
        }
      }
    } catch {
      // Directory missing or unreadable
    }
  }
  return orphans
}

export const load: PageServerLoad = async () => {
  const [report, rcloneStatus, orphanAssets] = await Promise.all([
    getDocsHealth(),
    readRcloneStatus(),
    scanOrphanAssets()
  ])
  return { report, rcloneStatus, orphanAssets }
}
