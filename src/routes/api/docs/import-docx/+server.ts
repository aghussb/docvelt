import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { json } from '@sveltejs/kit'
import mammoth from 'mammoth'
import { extractText } from 'unpdf'
import * as XLSX from 'xlsx'
import { IMAGES_DIR } from '$lib/server/paths'
import type { RequestHandler } from './$types'

const MAX_IMPORT_BYTES = 20 * 1024 * 1024
const SUPPORTED_EXTS = new Set([
  '.docx',
  '.pdf',
  '.xlsx',
  '.xls',
  '.csv',
  '.html',
  '.htm',
  '.md',
  '.txt',
  '.json'
])

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ''))
}

function escapeCell(value: unknown): string {
  return String(value ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\|/g, '\\|')
    .trim()
}

function rowsToMarkdownTable(rows: unknown[][]): string {
  const nonEmpty = rows.filter((r) => r.some((c) => String(c ?? '').trim() !== ''))
  if (nonEmpty.length === 0) return ''
  const colCount = Math.max(...nonEmpty.map((r) => r.length))
  const pad = (r: unknown[]) =>
    Array.from({ length: colCount }, (_, i) => escapeCell(r[i])).join(' | ')
  const header = `| ${pad(nonEmpty[0])} |`
  const sep = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`
  const body = nonEmpty.slice(1).map((r) => `| ${pad(r)} |`)
  return [header, sep, ...body].join('\n')
}

function htmlToMarkdown(rawHtml: string): string {
  let md = rawHtml.replace(/\r\n/g, '\n')

  // Convert tables first
  md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_m, tableInner: string) => {
    const rows: string[][] = []
    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
    let rowMatch: RegExpExecArray | null
    while ((rowMatch = rowRegex.exec(tableInner)) !== null) {
      const cells: string[] = []
      const cellRegex = /<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi
      let cellMatch: RegExpExecArray | null
      while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
        const clean = stripTags(cellMatch[1]).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim()
        cells.push(clean)
      }
      if (cells.length > 0) rows.push(cells)
    }
    const tableMd = rowsToMarkdownTable(rows)
    return tableMd ? `\n\n${tableMd}\n\n` : ''
  })

  // Headings
  for (let lvl = 6; lvl >= 1; lvl--) {
    const re = new RegExp(`<h${lvl}[^>]*>([\\s\\S]*?)<\\/h${lvl}>`, 'gi')
    md = md.replace(
      re,
      (_m, inner: string) => `\n\n${'#'.repeat(lvl)} ${stripTags(inner).trim()}\n\n`
    )
  }

  // Blockquotes
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner: string) => {
    const lines = stripTags(inner)
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    return lines.length > 0 ? `\n\n${lines.map((l) => `> ${l}`).join('\n')}\n\n` : ''
  })

  // Preformatted code blocks
  md = md.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_m, inner: string) => {
    return `\n\n\`\`\`\n${stripTags(inner).trim()}\n\`\`\`\n\n`
  })

  // Lists (ordered & unordered)
  md = md.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
    let idx = 1
    const items = inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm, liInner: string) => {
      return `${idx++}. ${liInner.trim()}\n`
    })
    return `\n\n${items.trim()}\n\n`
  })
  md = md.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    const items = inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm, liInner: string) => {
      return `- ${liInner.trim()}\n`
    })
    return `\n\n${items.trim()}\n\n`
  })

  // Inline formatting
  md = md.replace(/<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*\/?>/gi, '![$2]($1)')
  md = md.replace(/<img[^>]*alt="([^"]*)"[^>]*src="([^"]+)"[^>]*\/?>/gi, '![$1]($2)')
  md = md.replace(/<img[^>]*src="([^"]+)"[^>]*\/?>/gi, '![gambar]($1)')
  md = md.replace(
    /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,
    (_m, href: string, text: string) => {
      const label = stripTags(text).trim() || href
      return `[${label}](${href})`
    }
  )
  md = md.replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
  md = md.replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
  md = md.replace(/<(?:s|del|strike)[^>]*>([\s\S]*?)<\/(?:s|del|strike)>/gi, '~~$1~~')
  md = md.replace(/<u[^>]*>([\s\S]*?)<\/u>/gi, '<u>$1</u>')
  md = md.replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, '<sub>$1</sub>')
  md = md.replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, '<sup>$1</sup>')
  md = md.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
  md = md.replace(/<br\s*\/?>/gi, '\n')
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n\n')
  md = md.replace(/<[^>]+>/g, '')

  return decodeEntities(md)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function convertSpreadsheetToMarkdown(buffer: Buffer): string {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const sections: string[] = []
  const multiple = workbook.SheetNames.length > 1

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) continue
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
    const tableMd = rowsToMarkdownTable(rows)
    if (!tableMd) continue
    sections.push(multiple ? `## ${sheetName}\n\n${tableMd}` : tableMd)
  }

  return sections.join('\n\n')
}

function convertJsonToMarkdown(rawText: string): string {
  try {
    const parsed = JSON.parse(rawText) as unknown
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every((item) => item && typeof item === 'object' && !Array.isArray(item))
    ) {
      const keys = Array.from(
        new Set(parsed.flatMap((item) => Object.keys(item as Record<string, unknown>)))
      )
      if (keys.length > 0) {
        const rows = [
          keys,
          ...parsed.map((item) =>
            keys.map((k) => {
              const v = (item as Record<string, unknown>)[k]
              return typeof v === 'object' && v !== null ? JSON.stringify(v) : (v ?? '')
            })
          )
        ]
        return rowsToMarkdownTable(rows)
      }
    }
    return `\`\`\`json\n${JSON.stringify(parsed, null, 2)}\n\`\`\``
  } catch {
    return `\`\`\`json\n${rawText.trim()}\n\`\`\``
  }
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return json({ success: false, message: 'File impor wajib dipilih' }, { status: 400 })
    }

    const ext = path.extname(file.name).toLowerCase()
    if (!SUPPORTED_EXTS.has(ext)) {
      return json(
        {
          success: false,
          message:
            'Format tidak didukung. Gunakan .docx, .pdf, .xlsx, .xls, .csv, .html, .md, .txt, atau .json'
        },
        { status: 400 }
      )
    }
    if (file.size > MAX_IMPORT_BYTES) {
      return json({ success: false, message: 'Ukuran file maksimal 20 MB' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    let markdown = ''
    let extractedImages = 0
    let warnings = 0

    if (ext === '.docx') {
      await fs.mkdir(IMAGES_DIR, { recursive: true })
      const result = await mammoth.convertToHtml(
        { buffer },
        {
          convertImage: mammoth.images.imgElement(async (image) => {
            const contentType = image.contentType || 'image/png'
            const imgExt = contentType.split('/')[1]?.replace('jpeg', 'jpg') || 'png'
            const safeExt = /^[a-z0-9]+$/i.test(imgExt) ? imgExt.toLowerCase() : 'png'
            const imgName = `docx-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${safeExt}`
            const imgBuffer = await image.read()
            const targetPath = path.resolve(IMAGES_DIR, imgName)
            if (targetPath.startsWith(IMAGES_DIR + path.sep)) {
              await fs.writeFile(targetPath, imgBuffer)
              extractedImages += 1
            }
            return { src: `/images/${imgName}` }
          })
        }
      )
      markdown = htmlToMarkdown(result.value)
      warnings = result.messages.length
    } else if (ext === '.pdf') {
      const { text } = await extractText(new Uint8Array(arrayBuffer), { mergePages: false })
      const pages = (Array.isArray(text) ? text : [String(text ?? '')])
        .map((p) =>
          p
            .replace(/[ \t]+\n/g, '\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
        )
        .filter(Boolean)
      markdown =
        pages.length > 1
          ? pages.map((p, i) => `## Halaman ${i + 1}\n\n${p}`).join('\n\n')
          : (pages[0] ?? '')
    } else if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
      markdown = convertSpreadsheetToMarkdown(buffer)
    } else if (ext === '.html' || ext === '.htm') {
      markdown = htmlToMarkdown(buffer.toString('utf8'))
    } else if (ext === '.json') {
      markdown = convertJsonToMarkdown(buffer.toString('utf8'))
    } else {
      // .md / .txt
      const text = buffer.toString('utf8').replace(/\r\n/g, '\n').trim()
      if (ext === '.md' && text.startsWith('---\n')) {
        const endIdx = text.indexOf('\n---\n', 4)
        markdown = endIdx !== -1 ? text.slice(endIdx + 5).trim() : text
      } else {
        markdown = text
      }
    }

    if (!markdown.trim()) {
      return json(
        { success: false, message: `Tidak ada teks yang dapat diekstrak dari ${file.name}` },
        { status: 422 }
      )
    }

    return json({
      success: true,
      data: {
        markdown,
        extractedImages,
        warnings
      }
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengimpor file ke Markdown'
    return json({ success: false, message }, { status: 500 })
  }
}
