export interface MarkdownBlock {
  id: string
  content: string
  separator: string
}

export interface ParsedMarkdownDocument {
  frontmatter: string
  blocks: MarkdownBlock[]
}

/**
 * Splits a raw markdown document into frontmatter + lossless blocks
 * so rejoining untouched blocks yields the exact original string.
 */
export function splitMarkdownDocument(raw: string): ParsedMarkdownDocument {
  const normalized = raw.replace(/\r\n/g, '\n')
  let frontmatter = ''
  let body = normalized

  if (normalized.startsWith('---\n')) {
    const closeIdx = normalized.indexOf('\n---\n', 4)
    if (closeIdx !== -1) {
      frontmatter = normalized.slice(0, closeIdx + 5)
      body = normalized.slice(closeIdx + 5)
    }
  }

  const lines = body.split('\n')
  const blocks: MarkdownBlock[] = []
  let buffer: string[] = []
  let inFence = false
  let fenceChar = ''
  let i = 0
  let idCounter = 0

  const flush = (separator: string) => {
    const content = buffer.join('\n')
    if (content.length > 0 || blocks.length > 0) {
      blocks.push({
        id: `blk-${idCounter++}`,
        content,
        separator
      })
    }
    buffer = []
  }

  while (i < lines.length) {
    const line = lines[i]
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/)

    if (fenceMatch) {
      if (!inFence) {
        inFence = true
        fenceChar = fenceMatch[1][0]
      } else if (fenceMatch[1][0] === fenceChar) {
        inFence = false
        fenceChar = ''
      }
      buffer.push(line)
      i++
      continue
    }

    if (!inFence && line.trim() === '') {
      let blankCount = 0
      while (i < lines.length && lines[i].trim() === '') {
        blankCount++
        i++
      }
      if (buffer.length > 0) {
        flush('\n'.repeat(blankCount + 1))
      } else if (blocks.length > 0) {
        blocks[blocks.length - 1].separator += '\n'.repeat(blankCount)
      }
      continue
    }

    buffer.push(line)
    i++
  }

  if (buffer.length > 0) {
    flush('')
  }

  return { frontmatter, blocks }
}

export function joinMarkdownDocument(frontmatter: string, blocks: MarkdownBlock[]): string {
  const body = blocks.map((b) => `${b.content}${b.separator}`).join('')
  return `${frontmatter}${body}`
}
