export interface FileTreeNode {
  name: string
  comment: string
  isDir: boolean
  children: FileTreeNode[]
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Returns true if a code block looks like an ASCII directory tree
 * (contains box-drawing connectors like ├──, └──).
 */
export function looksLikeFileTree(code: string, lang: string): boolean {
  const lower = lang.toLowerCase()
  if (lower === 'tree' || lower === 'filetree') return true
  if (lower !== 'text' && lower !== 'txt' && lower !== '') return false
  return /[├└]──/.test(code)
}

function parseTreeLine(rawLine: string): { depth: number; name: string; comment: string } | null {
  const trimmedRight = rawLine.replace(/\s+$/, '')
  if (!trimmedRight.trim()) return null

  // Count box-drawing prefix depth (each level is typically 4 chars: "│   " or "    " or "├── " or "└── ")
  const prefixMatch = trimmedRight.match(/^((?:[│|]\s{2,3}|\s{2,4})*(?:[├└]──\s+|\|--\s+|`--\s+)?)/)
  const prefix = prefixMatch ? prefixMatch[1] : ''
  const rest = trimmedRight.slice(prefix.length).trim()
  if (!rest) return null

  const depth =
    prefix.length === 0
      ? 0
      : Math.max(
          1,
          (prefix.match(/[│|├└`]/g)?.length ?? 0) +
            Math.floor(prefix.replace(/[│|├└`─-]/g, '').length / 4)
        )

  // Actually calculate depth more accurately by normalizing connector segments
  let normalizedDepth = 0
  if (/[├└]──/.test(prefix)) {
    const beforeConnector = prefix.split(/[├└]──/)[0]
    normalizedDepth = Math.floor(beforeConnector.length / 4) + 1
  } else if (/\|--|`.--/.test(prefix)) {
    const beforeConnector = prefix.split(/\|--|`--/)[0]
    normalizedDepth = Math.floor(beforeConnector.length / 4) + 1
  } else if (prefix.trim() === '' && prefix.length > 0) {
    normalizedDepth = Math.floor(prefix.length / 2)
  } else if (prefix.length === 0) {
    normalizedDepth = 0
  } else {
    normalizedDepth = depth
  }

  // Split optional inline comment (`# ...`)
  const commentIdx = rest.indexOf(' # ')
  let name = rest
  let comment = ''
  if (commentIdx !== -1) {
    name = rest.slice(0, commentIdx).trim()
    comment = rest.slice(commentIdx + 3).trim()
  }

  return { depth: normalizedDepth, name, comment }
}

export function parseFileTree(raw: string): FileTreeNode[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n')
  const roots: FileTreeNode[] = []
  const stack: Array<{ depth: number; node: FileTreeNode }> = []

  for (const line of lines) {
    const parsed = parseTreeLine(line)
    if (!parsed) continue

    const isDir = parsed.name.endsWith('/')
    const node: FileTreeNode = {
      name: parsed.name,
      comment: parsed.comment,
      isDir,
      children: []
    }

    while (stack.length > 0 && stack[stack.length - 1].depth >= parsed.depth) {
      stack.pop()
    }

    if (stack.length === 0) {
      roots.push(node)
    } else {
      const parent = stack[stack.length - 1].node
      parent.isDir = true
      parent.children.push(node)
    }

    stack.push({ depth: parsed.depth, node })
  }

  return roots
}

export function getFileIconClass(filename: string): string {
  const lower = filename.toLowerCase()

  // Special filenames first
  if (lower === 'package.json' || lower === 'package-lock.json' || lower === '.npmrc')
    return 'ext-npm'
  if (lower.startsWith('vite.config.')) return 'ext-vite'
  if (lower.startsWith('tailwind.config.')) return 'ext-tailwind'
  if (lower === 'dockerfile' || lower.startsWith('docker-compose')) return 'ext-docker'
  if (lower === '.gitignore' || lower === '.gitattributes' || lower === '.gitmodules')
    return 'ext-git'
  if (lower === '.env' || lower.startsWith('.env.')) return 'ext-env'
  if (lower === 'svelte.config.js' || lower === 'svelte.config.ts') return 'ext-svelte'

  // Extension matching
  const ext = lower.includes('.') ? (lower.split('.').pop() ?? '') : ''
  const supported = new Set([
    'svelte',
    'ts',
    'js',
    'mjs',
    'cjs',
    'json',
    'css',
    'scss',
    'html',
    'md',
    'mdx',
    'vue',
    'py',
    'go',
    'rs',
    'php',
    'sql',
    'yaml',
    'yml',
    'toml',
    'sh',
    'svg',
    'png',
    'jpg',
    'webp',
    'prisma',
    'graphql',
    'txt',
    'pdf',
    'zip',
    'docx',
    'xlsx',
    'pptx',
    'csv',
    'xml',
    'mp4',
    'mp3'
  ])

  if (ext === 'tsx' || ext === 'mts' || ext === 'cts') return 'ext-ts'
  if (ext === 'jsx') return 'ext-js'
  if (ext === 'jpeg' || ext === 'gif' || ext === 'ico') return 'ext-png'
  if (ext === 'bash' || ext === 'zsh') return 'ext-sh'
  if (ext === 'gql') return 'ext-graphql'
  if (ext === 'doc') return 'ext-docx'
  if (ext === 'xls') return 'ext-xlsx'
  if (ext === 'ppt') return 'ext-pptx'
  if (ext === 'rar' || ext === '7z' || ext === 'tar' || ext === 'gz') return 'ext-zip'
  if (ext === 'webm') return 'ext-mp4'
  if (ext === 'wav') return 'ext-mp3'
  if (supported.has(ext)) return `ext-${ext}`

  return 'is-file'
}

function renderNodeHtml(node: FileTreeNode): string {
  const commentHtml = node.comment
    ? `<span class="doc-ft-comment">${escapeHtml(node.comment)}</span>`
    : ''

  if (node.isDir && node.children.length > 0) {
    const childrenHtml = node.children.map(renderNodeHtml).join('')
    return `<details class="doc-ft-dir" open><summary class="doc-ft-row doc-ft-summary"><span class="doc-ft-chevron" aria-hidden="true"></span><span class="doc-ft-icon is-folder" aria-hidden="true"></span><span class="doc-ft-name is-folder">${escapeHtml(node.name)}</span>${commentHtml}</summary><div class="doc-ft-children">${childrenHtml}</div></details>`
  }

  const iconClass = node.isDir ? 'is-folder' : getFileIconClass(node.name)
  const nameClass = node.isDir ? 'is-folder' : 'is-file'
  return `<div class="doc-ft-row doc-ft-leaf"><span class="doc-ft-spacer" aria-hidden="true"></span><span class="doc-ft-icon ${iconClass}" aria-hidden="true"></span><span class="doc-ft-name ${nameClass}">${escapeHtml(node.name)}</span>${commentHtml}</div>`
}

export function renderFileTreeHtml(rawCode: string): string {
  const roots = parseFileTree(rawCode)
  if (roots.length === 0) return ''

  const bodyHtml = roots.map(renderNodeHtml).join('')
  return `<div class="doc-filetree" data-filetree="true"><div class="doc-filetree-header"><span class="doc-filetree-label">File Tree</span><div class="doc-filetree-actions"><button type="button" class="doc-ft-action-btn" data-ft-toggle-all="true">Collapse All</button></div></div><div class="doc-filetree-body">${bodyHtml}</div></div>\n`
}
