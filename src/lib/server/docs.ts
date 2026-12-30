import matter from 'gray-matter'
import fs from 'node:fs/promises'
import path from 'node:path'
import type {
  DocDocument,
  DocGraphData,
  DocGraphEdge,
  DocGraphNode,
  DocGraphTreeNode,
  DocListItem,
  DocMeta,
  DocNode
} from '$lib/types/docs'
import { renderMarkdown, type RenderedMarkdown } from '$lib/utils/markdown'
import { titleFromSlug } from '$lib/utils/slugify'

import { CONTENT_DIR, FILES_DIR, IMAGES_DIR } from './paths'

const CONTENT_ROOT = CONTENT_DIR

interface CachedFileEntry {
  mtimeMs: number
  size: number
  raw: string
  meta: DocMeta
  body: string
  wikiRefs: string[]
  rendered?: RenderedMarkdown
}

const fileCache = new Map<string, CachedFileEntry>()
const WIKI_LINK_REGEX = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g

function extractWikiRefs(body: string): string[] {
  if (!body.includes('[[')) return []
  const refs: string[] = []
  for (const m of body.matchAll(WIKI_LINK_REGEX)) {
    const ref = (m[1] ?? '')
      .trim()
      .toLowerCase()
      .replace(/^\/+|\/+$/g, '')
    if (ref) refs.push(ref)
  }
  return refs
}

async function readParsedFile(
  filePath: string,
  fallbackSlug: string
): Promise<CachedFileEntry & { mtimeIso: string }> {
  const safePath = assertInsideContentRoot(filePath)
  const stat = await fs.stat(safePath)
  const cached = fileCache.get(safePath)

  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return { ...cached, mtimeIso: stat.mtime.toISOString() }
  }

  const raw = await fs.readFile(safePath, 'utf8')
  const { meta, body } = parseMeta(raw, fallbackSlug)
  const entry: CachedFileEntry = {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    raw,
    meta,
    body,
    wikiRefs: extractWikiRefs(body)
  }
  fileCache.set(safePath, entry)
  return { ...entry, mtimeIso: stat.mtime.toISOString() }
}

function assertSafeSlug(slug: string): string {
  const cleaned = slug.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (cleaned.includes('..') || cleaned.includes('\0')) {
    throw new Error('Invalid document path')
  }
  return cleaned
}

function assertInsideContentRoot(targetPath: string): string {
  const resolved = path.resolve(targetPath)
  if (resolved !== CONTENT_ROOT && !resolved.startsWith(CONTENT_ROOT + path.sep)) {
    throw new Error('Path traversal detected')
  }
  return resolved
}

async function ensureContentRoot(): Promise<void> {
  await fs.mkdir(CONTENT_ROOT, { recursive: true })
}

function parseMeta(raw: string, fallbackSlug: string): { meta: DocMeta; body: string } {
  const parsed = matter(raw)
  const headingMatch = parsed.content.match(/^#\s+(.+)$/m)
  const headingTitle = headingMatch
    ? headingMatch[1]
        .replace(/[`*_~[\]]/g, '')
        .replace(/\(.*?\)/g, '')
        .trim()
    : ''
  const title =
    typeof parsed.data.title === 'string' && parsed.data.title.trim()
      ? parsed.data.title.trim()
      : headingTitle || titleFromSlug(fallbackSlug)
  let description =
    typeof parsed.data.description === 'string' ? parsed.data.description.trim() : ''
  if (!description) {
    const firstParagraph = parsed.content
      .split(/\r?\n\s*\r?\n/)
      .map((block) => block.trim())
      .find(
        (block) =>
          block.length > 0 &&
          !block.startsWith('#') &&
          !block.startsWith('>') &&
          !block.startsWith('```') &&
          !block.startsWith('---') &&
          !block.startsWith('- ') &&
          !block.startsWith('|')
      )
    if (firstParagraph) {
      description = firstParagraph
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160)
    }
  }
  const order =
    typeof parsed.data.order === 'number' && Number.isFinite(parsed.data.order)
      ? parsed.data.order
      : 999
  const tags = Array.isArray(parsed.data.tags)
    ? parsed.data.tags
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .map((t) => t.trim().toLowerCase())
    : []
  const rawIcon = typeof parsed.data.icon === 'string' ? parsed.data.icon.trim().toLowerCase() : ''
  const icon = /^(lucide|devicon):[a-z0-9-]+$/.test(rawIcon) ? rawIcon : undefined
  const rawColor = typeof parsed.data.color === 'string' ? parsed.data.color.trim() : ''
  const color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : undefined

  return {
    meta: {
      title,
      description,
      order,
      tags,
      ...(icon ? { icon } : {}),
      ...(color ? { color } : {})
    },
    body: parsed.content
  }
}

async function resolveFolderIndexFile(folderPath: string): Promise<string | null> {
  for (const candidate of ['index.md', 'README.md']) {
    const full = assertInsideContentRoot(path.join(folderPath, candidate))
    try {
      const stat = await fs.stat(full)
      if (stat.isFile()) return full
    } catch {
      // try next candidate
    }
  }
  return null
}

async function resolveExistingFile(slug: string): Promise<string | null> {
  await ensureContentRoot()
  const safeSlug = assertSafeSlug(slug)

  if (!safeSlug || safeSlug === 'index') {
    return resolveFolderIndexFile(CONTENT_ROOT)
  }

  const directFile = assertInsideContentRoot(path.join(CONTENT_ROOT, `${safeSlug}.md`))
  try {
    const stat = await fs.stat(directFile)
    if (stat.isFile()) return directFile
  } catch {
    // fallback to folder index.md or README.md
  }

  return resolveFolderIndexFile(path.join(CONTENT_ROOT, safeSlug))
}

function sortNodes(nodes: DocNode[]): DocNode[] {
  return nodes
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order
      return a.title.localeCompare(b.title, 'id')
    })
    .map((node) => ({
      ...node,
      children: sortNodes(node.children)
    }))
}

async function buildTreeRecursive(dir: string, prefix: string): Promise<DocNode[]> {
  await ensureContentRoot()
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const nodes: DocNode[] = []

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const fullPath = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      const slug = prefix ? `${prefix}/${entry.name}` : entry.name
      const children = await buildTreeRecursive(fullPath, slug)
      const indexFile = await resolveFolderIndexFile(fullPath)
      let title = titleFromSlug(entry.name)
      let order = 500
      let hasIndex = false

      if (indexFile) {
        try {
          const { meta } = await readParsedFile(indexFile, slug)
          title = meta.title
          order = meta.order
          hasIndex = true
        } catch {
          // Directory without readable index
        }
      }

      nodes.push({
        name: entry.name,
        title,
        slug,
        order,
        isDirectory: true,
        hasIndex,
        children: children.filter((child) => child.slug !== slug)
      })
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      const baseName = entry.name.slice(0, -3)
      if (baseName === 'index' && prefix !== '') {
        continue
      }
      if (baseName === 'README' && prefix !== '') {
        const hasIndexMd = entries.some((e) => e.isFile() && e.name === 'index.md')
        if (!hasIndexMd) continue
      }
      const slug = baseName === 'index' ? 'index' : prefix ? `${prefix}/${baseName}` : baseName
      const { meta } = await readParsedFile(fullPath, slug)

      nodes.push({
        name: baseName,
        title: meta.title,
        slug,
        order: meta.order,
        isDirectory: false,
        children: []
      })
    }
  }

  return sortNodes(nodes)
}

export async function getCollections(): Promise<import('$lib/types/docs').DocCollection[]> {
  await ensureContentRoot()
  const entries = await fs.readdir(CONTENT_ROOT, { withFileTypes: true })
  const collections: import('$lib/types/docs').DocCollection[] = []

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue
    const id = entry.name
    const dirPath = path.join(CONTENT_ROOT, id)
    const indexFile = await resolveFolderIndexFile(dirPath)
    let title = titleFromSlug(id)
    let description = ''
    let icon: string | undefined
    let color: string | undefined

    if (indexFile) {
      try {
        const { meta } = await readParsedFile(indexFile, id)
        title = meta.title
        description = meta.description
        icon = meta.icon
        color = meta.color
      } catch {
        // No readable index file in collection
      }
    }

    const tree = await buildTreeRecursive(dirPath, id)
    const pageCount = flattenDocTree(tree).length
    const firstDoc = flattenDocTree(tree)[0]
    const href = firstDoc ? `/docs/${firstDoc.slug}` : `/docs/${id}`

    collections.push({
      id,
      title,
      description,
      ...(icon ? { icon } : {}),
      ...(color ? { color } : {}),
      pageCount,
      href
    })
  }

  return collections.sort((a, b) => a.title.localeCompare(b.title, 'id'))
}

export async function getDocTree(collection?: string): Promise<DocNode[]> {
  if (!collection) {
    return buildTreeRecursive(CONTENT_ROOT, '')
  }
  const safeCollection = assertSafeSlug(collection)
  const dirPath = assertInsideContentRoot(path.join(CONTENT_ROOT, safeCollection))
  try {
    const stat = await fs.stat(dirPath)
    if (!stat.isDirectory()) return []
  } catch {
    return []
  }
  return buildTreeRecursive(dirPath, safeCollection)
}

export function flattenDocTree(nodes: DocNode[]): DocNode[] {
  const result: DocNode[] = []
  for (const node of nodes) {
    if (!node.isDirectory || node.hasIndex) {
      result.push(node)
    }
    if (node.children.length > 0) {
      result.push(...flattenDocTree(node.children))
    }
  }
  return result
}

export async function getDocBySlug(slug: string): Promise<DocDocument | null> {
  const safeSlug = assertSafeSlug(slug) || 'index'
  const filePath = await resolveExistingFile(safeSlug)
  if (!filePath) return null

  const relFilePath = path.relative(CONTENT_ROOT, filePath).replace(/\\/g, '/')
  const entry = await readParsedFile(filePath, safeSlug)
  const cachedEntry = fileCache.get(assertInsideContentRoot(filePath))

  let rendered = cachedEntry?.rendered
  if (!rendered) {
    rendered = renderMarkdown(entry.body, { currentFilePath: relFilePath })
    if (cachedEntry) {
      cachedEntry.rendered = rendered
    }
  }

  return {
    slug: safeSlug === '' ? 'index' : safeSlug,
    filePath: relFilePath,
    meta: entry.meta,
    raw: entry.raw,
    body: entry.body,
    html: rendered.html,
    headings: rendered.headings,
    updatedAt: entry.mtimeIso
  }
}

export async function createDoc(input: {
  slug: string
  title: string
  description?: string
  order?: number
  content?: string
}): Promise<DocDocument> {
  await ensureContentRoot()
  const safeSlug = assertSafeSlug(input.slug)
  if (!safeSlug) {
    throw new Error('Slug tidak valid')
  }

  const targetPath = assertInsideContentRoot(path.join(CONTENT_ROOT, `${safeSlug}.md`))
  try {
    await fs.access(targetPath)
    throw new Error('Halaman dengan slug tersebut sudah ada')
  } catch (err) {
    if (err instanceof Error && err.message === 'Halaman dengan slug tersebut sudah ada') {
      throw err
    }
  }

  await fs.mkdir(path.dirname(targetPath), { recursive: true })

  const descriptionLine = (input.description ?? '').trim()
  const orderValue = typeof input.order === 'number' ? input.order : 10
  const bodyContent =
    input.content?.trim() || `# ${input.title.trim()}\n\nTulis konten dokumentasi di sini.\n`

  const raw = matter.stringify(bodyContent + '\n', {
    title: input.title.trim(),
    description: descriptionLine,
    order: orderValue
  })

  await fs.writeFile(targetPath, raw, 'utf8')
  const created = await getDocBySlug(safeSlug)
  if (!created) throw new Error('Gagal membaca ulang dokumen yang baru dibuat')
  return created
}

function extractLocalAssetUrls(markdown: string): Set<string> {
  const found = new Set<string>()
  const regex = /\/(?:images|files)\/([^\s"')\]>?#]+)/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(markdown)) !== null) {
    const raw = match[0]
    try {
      found.add(decodeURIComponent(raw))
    } catch {
      found.add(raw)
    }
  }
  return found
}

async function collectAllMarkdownFiles(dir: string): Promise<string[]> {
  let entries
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const files: string[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await collectAllMarkdownFiles(full)))
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      files.push(full)
    }
  }
  return files
}

async function cleanupUnreferencedAssets(removedUrls: string[], excludeFilePath: string) {
  if (removedUrls.length === 0) return

  const mdFiles = await collectAllMarkdownFiles(CONTENT_ROOT)
  const stillReferenced = new Set<string>()
  const excludedResolved = path.resolve(excludeFilePath)

  for (const mdFile of mdFiles) {
    if (path.resolve(mdFile) === excludedResolved) continue
    try {
      const text = await fs.readFile(mdFile, 'utf8')
      const refs = extractLocalAssetUrls(text)
      for (const candidate of removedUrls) {
        if (refs.has(candidate)) stillReferenced.add(candidate)
      }
    } catch {
      // Ignore unreadable files
    }
    if (stillReferenced.size === removedUrls.length) return
  }

  for (const url of removedUrls) {
    if (stillReferenced.has(url)) continue
    let baseDir: string | null = null
    let filename = ''
    if (url.startsWith('/images/')) {
      baseDir = IMAGES_DIR
      filename = path.basename(url.slice('/images/'.length))
    } else if (url.startsWith('/files/')) {
      baseDir = FILES_DIR
      filename = path.basename(url.slice('/files/'.length))
    }
    if (!baseDir || !filename || filename === '.gitkeep') continue
    const targetPath = path.resolve(baseDir, filename)
    if (!targetPath.startsWith(baseDir + path.sep)) continue
    try {
      await fs.unlink(targetPath)
    } catch {
      // Ignore ENOENT / already deleted files
    }
  }
}

export async function updateDoc(slug: string, rawContent: string): Promise<DocDocument> {
  const safeSlug = assertSafeSlug(slug) || 'index'
  const filePath = await resolveExistingFile(safeSlug)
  if (!filePath) {
    throw new Error('Dokumen tidak ditemukan')
  }

  const safePath = assertInsideContentRoot(filePath)
  const previousRaw = await fs.readFile(safePath, 'utf8')
  await fs.writeFile(safePath, rawContent, 'utf8')
  fileCache.delete(safePath)

  // Clean up local /images/* & /files/* removed in this save (only if unused by all other docs)
  const oldAssets = extractLocalAssetUrls(previousRaw)
  const newAssets = extractLocalAssetUrls(rawContent)
  const removedAssets = Array.from(oldAssets).filter((u) => !newAssets.has(u))
  if (removedAssets.length > 0) {
    await cleanupUnreferencedAssets(removedAssets, safePath)
  }

  const updated = await getDocBySlug(safeSlug)
  if (!updated) throw new Error('Gagal membaca ulang dokumen setelah disimpan')
  return updated
}

export async function reorderDocs(
  items: Array<{ slug: string; order: number }>
): Promise<{ updatedCount: number }> {
  let updatedCount = 0
  for (const item of items) {
    const safeSlug = assertSafeSlug(item.slug)
    if (!safeSlug) continue
    const filePath = await resolveExistingFile(safeSlug)
    if (!filePath) continue
    const safePath = assertInsideContentRoot(filePath)
    const raw = await fs.readFile(safePath, 'utf8')
    const parsed = matter(raw)
    const nextOrder = Math.max(1, Math.round(item.order))
    if (parsed.data.order === nextOrder) continue
    const nextData = { ...parsed.data, order: nextOrder }
    const nextRaw = matter.stringify(parsed.content, nextData)
    await fs.writeFile(safePath, nextRaw, 'utf8')
    fileCache.delete(safePath)
    updatedCount += 1
  }
  return { updatedCount }
}

export async function deleteDoc(slug: string): Promise<void> {
  const safeSlug = assertSafeSlug(slug)
  if (!safeSlug || safeSlug === 'index') {
    throw new Error('Halaman beranda (index) tidak dapat dihapus')
  }

  const filePath = await resolveExistingFile(safeSlug)
  if (!filePath) {
    throw new Error('Dokumen tidak ditemukan')
  }

  const safePath = assertInsideContentRoot(filePath)
  await fs.unlink(safePath)
  fileCache.delete(safePath)

  // Clean up empty parent directories up to CONTENT_ROOT
  let currentDir = path.dirname(filePath)
  while (currentDir !== CONTENT_ROOT && currentDir.startsWith(CONTENT_ROOT + path.sep)) {
    const remaining = await fs.readdir(currentDir)
    if (remaining.length === 0) {
      await fs.rmdir(currentDir)
      currentDir = path.dirname(currentDir)
    } else {
      break
    }
  }
}

export async function searchDocs(query: string): Promise<DocListItem[]> {
  const trimmed = query.trim().toLowerCase()
  const tree = await getDocTree()
  const flat = flattenDocTree(tree)
  const results: DocListItem[] = []

  const entries = await Promise.all(
    flat.map(async (node) => {
      const filePath = await resolveExistingFile(node.slug)
      if (!filePath) return null
      const parsed = await readParsedFile(filePath, node.slug)
      return { slug: node.slug, parsed }
    })
  )

  for (const item of entries) {
    if (!item) continue
    const { slug, parsed } = item

    const plainBody = parsed.body
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#>*_`[\]()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    if (!trimmed) {
      results.push({
        slug,
        title: parsed.meta.title,
        description: parsed.meta.description,
        excerpt: plainBody.slice(0, 140),
        tags: parsed.meta.tags ?? []
      })
      continue
    }

    const tagsText = (parsed.meta.tags ?? []).join(' ')
    const haystack =
      `${parsed.meta.title} ${parsed.meta.description} ${slug} ${tagsText} ${plainBody}`.toLowerCase()
    if (!haystack.includes(trimmed)) continue

    const idx = plainBody.toLowerCase().indexOf(trimmed)
    const start = Math.max(0, idx - 45)
    const excerpt =
      (start > 0 ? '…' : '') +
      plainBody.slice(start, start + 145) +
      (start + 145 < plainBody.length ? '…' : '')

    results.push({
      slug,
      title: parsed.meta.title,
      description: parsed.meta.description,
      excerpt: idx >= 0 ? excerpt : parsed.meta.description || plainBody.slice(0, 140),
      tags: parsed.meta.tags ?? []
    })
  }

  return results.slice(0, 20)
}

export async function createCollection(input: {
  id: string
  title: string
  description?: string
  icon?: string
  color?: string
}): Promise<import('$lib/types/docs').DocCollection> {
  await ensureContentRoot()
  const safeId = assertSafeSlug(input.id)
  if (!safeId || safeId.includes('/')) {
    throw new Error('ID koleksi tidak valid')
  }

  const dirPath = assertInsideContentRoot(path.join(CONTENT_ROOT, safeId))
  try {
    await fs.access(dirPath)
    throw new Error('Koleksi dengan ID folder tersebut sudah ada')
  } catch (err) {
    if (err instanceof Error && err.message.includes('sudah ada')) throw err
  }

  const cleanIcon = input.icon && /^(lucide|devicon):[a-z0-9-]+$/.test(input.icon) ? input.icon : ''
  const cleanColor = input.color && /^#[0-9a-fA-F]{6}$/.test(input.color) ? input.color : ''

  await fs.mkdir(dirPath, { recursive: true })
  const indexContent = matter.stringify(`# ${input.title.trim()}\n\nTulis dokumentasi di sini.\n`, {
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    order: 1,
    ...(cleanIcon ? { icon: cleanIcon } : {}),
    ...(cleanColor ? { color: cleanColor } : {})
  })
  await fs.writeFile(path.join(dirPath, 'index.md'), indexContent, 'utf8')

  return {
    id: safeId,
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    ...(cleanIcon ? { icon: cleanIcon } : {}),
    ...(cleanColor ? { color: cleanColor } : {}),
    pageCount: 1,
    href: `/docs/${safeId}`
  }
}

export async function renameCollection(
  oldId: string,
  input: { newId: string; title: string; description?: string; icon?: string; color?: string }
): Promise<import('$lib/types/docs').DocCollection> {
  await ensureContentRoot()
  const safeOld = assertSafeSlug(oldId)
  const safeNew = assertSafeSlug(input.newId)
  if (!safeOld || !safeNew || safeOld.includes('/') || safeNew.includes('/')) {
    throw new Error('ID koleksi tidak valid')
  }

  const oldPath = assertInsideContentRoot(path.join(CONTENT_ROOT, safeOld))
  const newPath = assertInsideContentRoot(path.join(CONTENT_ROOT, safeNew))

  await fs.access(oldPath)

  if (safeOld !== safeNew) {
    try {
      await fs.access(newPath)
      throw new Error('Koleksi dengan ID folder baru sudah ada')
    } catch (err) {
      if (err instanceof Error && err.message.includes('sudah ada')) throw err
    }
    await fs.rename(oldPath, newPath)
    fileCache.clear()
  }

  const indexPath = path.join(newPath, 'index.md')
  let body = `# ${input.title.trim()}\n\nTulis dokumentasi di sini.\n`
  let existingData: Record<string, unknown> = {}

  try {
    const raw = await fs.readFile(indexPath, 'utf8')
    const parsed = matter(raw)
    body = parsed.content
    existingData = { ...parsed.data }
  } catch {
    // create index.md if missing
  }

  const nextIcon =
    input.icon === undefined
      ? typeof existingData.icon === 'string'
        ? existingData.icon
        : ''
      : input.icon.trim()
  const nextColor =
    input.color === undefined
      ? typeof existingData.color === 'string'
        ? existingData.color
        : ''
      : input.color.trim()

  const cleanIcon = /^(lucide|devicon):[a-z0-9-]+$/.test(nextIcon) ? nextIcon : ''
  const cleanColor = /^#[0-9a-fA-F]{6}$/.test(nextColor) ? nextColor : ''

  delete existingData.icon
  delete existingData.color

  const updatedRaw = matter.stringify(body, {
    ...existingData,
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    order: typeof existingData.order === 'number' ? existingData.order : 1,
    ...(cleanIcon ? { icon: cleanIcon } : {}),
    ...(cleanColor ? { color: cleanColor } : {})
  })
  await fs.writeFile(indexPath, updatedRaw, 'utf8')
  fileCache.clear()

  const tree = await buildTreeRecursive(newPath, safeNew)
  const flat = flattenDocTree(tree)
  return {
    id: safeNew,
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    ...(cleanIcon ? { icon: cleanIcon } : {}),
    ...(cleanColor ? { color: cleanColor } : {}),
    pageCount: flat.length,
    href: flat[0] ? `/docs/${flat[0].slug}` : `/docs/${safeNew}`
  }
}

export async function deleteCollection(id: string): Promise<void> {
  await ensureContentRoot()
  const safeId = assertSafeSlug(id)
  if (!safeId || safeId.includes('/')) {
    throw new Error('ID koleksi tidak valid')
  }

  const dirPath = assertInsideContentRoot(path.join(CONTENT_ROOT, safeId))
  await fs.rm(dirPath, { recursive: true, force: false })
  fileCache.clear()
}

export async function getBacklinks(
  targetSlug: string,
  existingTree?: DocNode[]
): Promise<Array<{ slug: string; title: string }>> {
  const tree = existingTree ?? (await getDocTree())
  const flat = flattenDocTree(tree)
  const targetLower = targetSlug.toLowerCase()
  const targetLast = targetLower.split('/').pop() ?? targetLower

  const matches = await Promise.all(
    flat.map(async (node) => {
      if (node.slug === targetSlug) return null
      const filePath = await resolveExistingFile(node.slug)
      if (!filePath) return null
      const entry = await readParsedFile(filePath, node.slug)
      if (entry.wikiRefs.length === 0) return null
      const matched = entry.wikiRefs.some((ref) => ref === targetLower || ref === targetLast)
      return matched ? { slug: node.slug, title: entry.meta.title } : null
    })
  )

  return matches.filter((item): item is { slug: string; title: string } => item !== null)
}

function extractRelativeMdLinks(body: string, filePath: string): string[] {
  const results: string[] = []
  const cleanedBody = body.replace(/```[\s\S]*?```/g, ' ')
  const linkRegex = /\[[^\]]+\]\(([^)#?\s]+\.md)(?:[#?][^)]*)?\)/gi
  const baseDir = path.posix.dirname(filePath.replace(/\\/g, '/'))

  for (const m of cleanedBody.matchAll(linkRegex)) {
    const rawHref = (m[1] ?? '').trim()
    if (!rawHref || /^(?:https?:\/\/|\/|mailto:)/i.test(rawHref)) continue
    const resolved = path.posix.normalize(path.posix.join(baseDir, rawHref))
    if (resolved.startsWith('..')) continue
    const slug = resolved.replace(/\.md$/i, '').replace(/\/README$/i, '')
    results.push(slug.toLowerCase())
    // Also push with /README stripped/kept variants
    if (/\/README$/i.test(resolved.replace(/\.md$/i, ''))) {
      results.push(resolved.replace(/\.md$/i, '').toLowerCase())
    }
  }
  return results
}

function buildGraphTree(nodes: DocNode[], collectionId: string): DocGraphTreeNode[] {
  return nodes.map((node) => {
    const item: DocGraphTreeNode = {
      name: node.title,
      slug: node.slug,
      collection: collectionId,
      href: !node.isDirectory || node.hasIndex ? `/docs/${node.slug}` : undefined
    }
    if (node.children.length > 0) {
      item.children = buildGraphTree(node.children, collectionId)
    }
    return item
  })
}

export async function getGraphData(
  existingCollections?: import('$lib/types/docs').DocCollection[],
  existingTree?: DocNode[]
): Promise<DocGraphData> {
  const [collections, tree] = await Promise.all([
    existingCollections ? Promise.resolve(existingCollections) : getCollections(),
    existingTree ? Promise.resolve(existingTree) : getDocTree()
  ])
  const flat = flattenDocTree(tree)

  const slugByLower = new Map<string, string>()
  const slugByLast = new Map<string, string>()
  const nodeMap = new Map<string, DocGraphNode>()

  for (const col of collections) {
    nodeMap.set(col.id, {
      id: col.id,
      title: col.title,
      collection: col.id,
      href: col.href,
      degree: 0,
      isCollection: true
    })
    slugByLower.set(col.id.toLowerCase(), col.id)
  }

  for (const node of flat) {
    const collection = node.slug.includes('/') ? node.slug.split('/')[0] : node.slug
    if (!nodeMap.has(node.slug)) {
      nodeMap.set(node.slug, {
        id: node.slug,
        title: node.title,
        collection,
        href: `/docs/${node.slug}`,
        degree: 0
      })
    }
    const lower = node.slug.toLowerCase()
    slugByLower.set(lower, node.slug)
    const last = lower.split('/').pop()
    if (last && !slugByLast.has(last)) {
      slugByLast.set(last, node.slug)
    }
  }

  const edges: DocGraphEdge[] = []
  const edgeKeys = new Set<string>()
  const pushEdge = (source: string, target: string, type: DocGraphEdge['type']) => {
    if (!source || !target || source === target) return
    if (!nodeMap.has(source) || !nodeMap.has(target)) return
    const key = type === 'structure' ? `s:${source}->${target}` : `l:${source}->${target}`
    if (edgeKeys.has(key)) return
    edgeKeys.add(key)
    edges.push({ source, target, type })
    const srcNode = nodeMap.get(source)
    const tgtNode = nodeMap.get(target)
    if (srcNode) srcNode.degree += 1
    if (tgtNode) tgtNode.degree += 1
  }

  // Structure edges (parent folder / collection -> child doc)
  const addStructureEdges = (nodes: DocNode[], parentId: string | null) => {
    for (const node of nodes) {
      const hasPage = nodeMap.has(node.slug)
      const nextParent = hasPage ? node.slug : parentId
      if (parentId && hasPage) {
        pushEdge(parentId, node.slug, 'structure')
      }
      if (node.children.length > 0) {
        addStructureEdges(node.children, nextParent)
      }
    }
  }
  addStructureEdges(tree, null)

  // Wiki-links & relative .md links
  await Promise.all(
    flat.map(async (node) => {
      const filePath = await resolveExistingFile(node.slug)
      if (!filePath) return
      const relPath = path.relative(CONTENT_ROOT, filePath).replace(/\\/g, '/')
      const entry = await readParsedFile(filePath, node.slug)

      for (const ref of entry.wikiRefs) {
        const target = slugByLower.get(ref) ?? slugByLast.get(ref)
        if (target) pushEdge(node.slug, target, 'wiki')
      }

      for (const relRef of extractRelativeMdLinks(entry.body, relPath)) {
        const target = slugByLower.get(relRef)
        if (target) pushEdge(node.slug, target, 'relative')
      }
    })
  )

  const treeRoot: DocGraphTreeNode = {
    name: 'docvelt',
    children: tree.map((node) => {
      const col = collections.find((c) => c.id === node.slug)
      return {
        name: col?.title ?? node.title,
        slug: node.slug,
        collection: node.slug,
        href: col?.href ?? (node.hasIndex ? `/docs/${node.slug}` : undefined),
        children: buildGraphTree(node.children, node.slug)
      }
    })
  }

  return {
    nodes: Array.from(nodeMap.values()),
    edges,
    categories: collections.map((c) => ({ id: c.id, name: c.title })),
    treeRoot
  }
}

export interface BrokenLinkItem {
  sourceSlug: string
  sourceTitle: string
  sourceCollection: string
  target: string
  kind: 'wiki' | 'relative'
}

export interface OrphanDocItem {
  slug: string
  title: string
  collection: string
  href: string
}

export interface DocsHealthReport {
  totalDocs: number
  totalLinks: number
  brokenLinks: BrokenLinkItem[]
  orphanDocs: OrphanDocItem[]
}

export async function getDocsHealth(): Promise<DocsHealthReport> {
  const tree = await getDocTree()
  const flat = flattenDocTree(tree).filter((n) => !n.isDirectory || n.hasIndex)
  const slugByLower = new Map<string, string>()
  const slugByLast = new Map<string, string>()

  for (const node of flat) {
    const lower = node.slug.toLowerCase()
    slugByLower.set(lower, node.slug)
    const last = lower.split('/').pop()
    if (last && !slugByLast.has(last)) {
      slugByLast.set(last, node.slug)
    }
  }

  const incoming = new Set<string>()
  const brokenLinks: BrokenLinkItem[] = []
  let totalLinks = 0

  await Promise.all(
    flat.map(async (node) => {
      const filePath = await resolveExistingFile(node.slug)
      if (!filePath) return
      const relPath = path.relative(CONTENT_ROOT, filePath).replace(/\\/g, '/')
      const entry = await readParsedFile(filePath, node.slug)
      const col = node.slug.split('/')[0] || 'root'

      for (const ref of entry.wikiRefs) {
        totalLinks += 1
        const target = slugByLower.get(ref) ?? slugByLast.get(ref)
        if (target) {
          incoming.add(target)
        } else {
          brokenLinks.push({
            sourceSlug: node.slug,
            sourceTitle: entry.meta.title,
            sourceCollection: col,
            target: `[[${ref}]]`,
            kind: 'wiki'
          })
        }
      }

      for (const relRef of extractRelativeMdLinks(entry.body, relPath)) {
        totalLinks += 1
        const target = slugByLower.get(relRef)
        if (target) {
          incoming.add(target)
        } else {
          brokenLinks.push({
            sourceSlug: node.slug,
            sourceTitle: entry.meta.title,
            sourceCollection: col,
            target: relRef,
            kind: 'relative'
          })
        }
      }
    })
  )

  const orphanDocs: OrphanDocItem[] = []
  for (const node of flat) {
    // Collection root index pages are entry points, not orphans
    if (!node.slug.includes('/') && node.hasIndex) continue
    if (!incoming.has(node.slug)) {
      orphanDocs.push({
        slug: node.slug,
        title: node.title,
        collection: node.slug.split('/')[0] || 'root',
        href: node.slug === 'index' ? '/docs/index' : `/docs/${node.slug}`
      })
    }
  }

  brokenLinks.sort((a, b) => a.sourceSlug.localeCompare(b.sourceSlug))
  orphanDocs.sort((a, b) => a.slug.localeCompare(b.slug))

  return {
    totalDocs: flat.length,
    totalLinks,
    brokenLinks,
    orphanDocs
  }
}

export interface TagExplorerGroup {
  tag: string
  count: number
  docs: Array<{
    slug: string
    title: string
    description: string
    collection: string
    href: string
  }>
}

export interface TagsExplorerData {
  totalDocs: number
  tags: TagExplorerGroup[]
  missingTags: Array<{ slug: string; title: string; collection: string; href: string }>
  missingDescription: Array<{ slug: string; title: string; collection: string; href: string }>
}

export async function getTagsExplorerData(): Promise<TagsExplorerData> {
  const tree = await getDocTree()
  const flat = flattenDocTree(tree).filter((n) => !n.isDirectory || n.hasIndex)

  const tagMap = new Map<string, TagExplorerGroup['docs']>()
  const missingTags: TagsExplorerData['missingTags'] = []
  const missingDescription: TagsExplorerData['missingDescription'] = []

  await Promise.all(
    flat.map(async (node) => {
      const filePath = await resolveExistingFile(node.slug)
      if (!filePath) return
      const entry = await readParsedFile(filePath, node.slug)
      const collection = node.slug.split('/')[0] || 'root'
      const href = node.slug === 'index' ? '/docs/index' : `/docs/${node.slug}`
      const docInfo = {
        slug: node.slug,
        title: entry.meta.title,
        description: entry.meta.description,
        collection,
        href
      }

      const tags = entry.meta.tags ?? []
      if (tags.length === 0) {
        missingTags.push({ slug: node.slug, title: entry.meta.title, collection, href })
      } else {
        for (const rawTag of tags) {
          const tag = rawTag.trim().toLowerCase()
          if (!tag) continue
          const list = tagMap.get(tag)
          if (list) list.push(docInfo)
          else tagMap.set(tag, [docInfo])
        }
      }

      if (!entry.meta.description.trim()) {
        missingDescription.push({ slug: node.slug, title: entry.meta.title, collection, href })
      }
    })
  )

  const tags: TagExplorerGroup[] = Array.from(tagMap.entries())
    .map(([tag, docs]) => ({
      tag,
      count: docs.length,
      docs: docs.sort((a, b) => a.title.localeCompare(b.title))
    }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))

  return {
    totalDocs: flat.length,
    tags,
    missingTags: missingTags.sort((a, b) => a.slug.localeCompare(b.slug)),
    missingDescription: missingDescription.sort((a, b) => a.slug.localeCompare(b.slug))
  }
}

export async function moveDoc(input: {
  oldSlug: string
  newSlug: string
  order?: number
}): Promise<{ slug: string; title: string; order: number }> {
  await ensureContentRoot()
  const safeOld = assertSafeSlug(input.oldSlug)
  const safeNew = assertSafeSlug(input.newSlug)
  if (!safeOld || !safeNew) {
    throw new Error('Slug asal atau tujuan tidak valid')
  }

  const oldPath = await resolveExistingFile(safeOld)
  if (!oldPath) {
    throw new Error('Dokumen asal tidak ditemukan')
  }

  const isOldIndex = path.basename(oldPath) === 'index.md'
  let targetPath = assertInsideContentRoot(
    path.join(CONTENT_ROOT, isOldIndex ? path.join(safeNew, 'index.md') : `${safeNew}.md`)
  )

  if (safeOld !== safeNew) {
    const existingTarget = await resolveExistingFile(safeNew)
    if (existingTarget) {
      throw new Error('Sudah ada dokumen di path tujuan tersebut')
    }
    await fs.mkdir(path.dirname(targetPath), { recursive: true })
    await fs.rename(oldPath, targetPath)
  } else {
    targetPath = oldPath
  }

  const raw = await fs.readFile(targetPath, 'utf8')
  const parsed = matter(raw)
  const data = { ...parsed.data }
  if (typeof input.order === 'number' && Number.isFinite(input.order)) {
    data.order = Math.max(0, Math.min(9999, Math.round(input.order)))
  }

  if (typeof input.order === 'number') {
    await fs.writeFile(targetPath, matter.stringify(parsed.content, data), 'utf8')
  }

  fileCache.clear()
  return {
    slug: safeNew,
    title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : safeNew,
    order: typeof data.order === 'number' ? data.order : 999
  }
}

export async function collectCollectionFilesForZip(collectionId: string): Promise<{
  mdFiles: Array<{ zipPath: string; content: Buffer }>
  assetPaths: string[]
}> {
  await ensureContentRoot()
  const safeId = assertSafeSlug(collectionId)
  if (!safeId || safeId.includes('/')) {
    throw new Error('ID koleksi tidak valid')
  }
  const dirPath = assertInsideContentRoot(path.join(CONTENT_ROOT, safeId))
  await fs.access(dirPath)

  const mdFiles: Array<{ zipPath: string; content: Buffer }> = []
  const assetSet = new Set<string>()
  const assetRegex = /(?:\/files\/|\/images\/)([a-zA-Z0-9._-]+)/g

  const walk = async (cur: string) => {
    const entries = await fs.readdir(cur, { withFileTypes: true })
    for (const entry of entries) {
      const full = path.join(cur, entry.name)
      if (entry.isDirectory()) {
        await walk(full)
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        const rel = path.relative(dirPath, full).replace(/\\/g, '/')
        const buf = await fs.readFile(full)
        mdFiles.push({ zipPath: `${safeId}/${rel}`, content: buf })
        const text = buf.toString('utf8')
        for (const m of text.matchAll(assetRegex)) {
          if (m[0]) assetSet.add(m[0])
        }
      }
    }
  }

  await walk(dirPath)
  return { mdFiles, assetPaths: Array.from(assetSet) }
}
