import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from 'docx'
import { marked, type Token, type Tokens } from 'marked'
import type { DocDocument } from '$lib/types/docs'

const FONT_SANS = 'Calibri'
const FONT_MONO = 'Consolas'
const COLOR_TEXT = '18181B'
const COLOR_MUTED = '52525B'
const COLOR_ACCENT = 'EA580C'
const COLOR_BORDER = 'D4D4D8'
const COLOR_CODE_BG = 'F4F4F5'
const COLOR_QUOTE_BG = 'FFF7ED'
const COLOR_TABLE_HEAD = 'F4F4F5'

type InlineStyle = {
  bold?: boolean
  italics?: boolean
  strike?: boolean
  code?: boolean
  color?: string
}

function normalizeWikilinks(input: string): string {
  return input.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, target: string, label?: string) =>
    (label ?? target).trim()
  )
}

function stripContainerDirectives(markdown: string): string {
  return markdown
    .replace(/^:::(code-group|tabs|tab|details|note|tip|warning|caution)[^\n]*$/gim, '')
    .replace(/^:::$/gm, '')
}

function buildInlineRuns(
  tokens: Token[] | undefined,
  style: InlineStyle = {}
): Array<TextRun | ExternalHyperlink> {
  if (!tokens?.length) return []
  const out: Array<TextRun | ExternalHyperlink> = []

  for (const token of tokens) {
    switch (token.type) {
      case 'text': {
        const t = token as Tokens.Text
        if (t.tokens?.length) {
          out.push(...buildInlineRuns(t.tokens, style))
        } else {
          out.push(
            new TextRun({
              text: normalizeWikilinks(t.text),
              font: style.code ? FONT_MONO : FONT_SANS,
              size: style.code ? 19 : 21,
              bold: style.bold,
              italics: style.italics,
              strike: style.strike,
              color: style.color ?? COLOR_TEXT,
              shading: style.code ? { type: ShadingType.CLEAR, fill: COLOR_CODE_BG } : undefined
            })
          )
        }
        break
      }
      case 'strong': {
        const t = token as Tokens.Strong
        out.push(...buildInlineRuns(t.tokens, { ...style, bold: true }))
        break
      }
      case 'em': {
        const t = token as Tokens.Em
        out.push(...buildInlineRuns(t.tokens, { ...style, italics: true }))
        break
      }
      case 'del': {
        const t = token as Tokens.Del
        out.push(...buildInlineRuns(t.tokens, { ...style, strike: true }))
        break
      }
      case 'codespan': {
        const t = token as Tokens.Codespan
        out.push(
          new TextRun({
            text: ` ${t.text} `,
            font: FONT_MONO,
            size: 19,
            bold: style.bold,
            italics: style.italics,
            color: 'B45309',
            shading: { type: ShadingType.CLEAR, fill: COLOR_CODE_BG }
          })
        )
        break
      }
      case 'link': {
        const t = token as Tokens.Link
        const labelRuns = buildInlineRuns(t.tokens, {
          ...style,
          color: COLOR_ACCENT
        })
        if (/^https?:\/\//i.test(t.href)) {
          out.push(
            new ExternalHyperlink({
              link: t.href,
              children:
                labelRuns.length > 0
                  ? (labelRuns as TextRun[])
                  : [
                      new TextRun({
                        text: t.text || t.href,
                        font: FONT_SANS,
                        size: 21,
                        color: COLOR_ACCENT,
                        underline: {}
                      })
                    ]
            })
          )
        } else {
          out.push(...labelRuns)
        }
        break
      }
      case 'image': {
        const t = token as Tokens.Image
        out.push(
          new TextRun({
            text: t.text ? `[Gambar: ${t.text}]` : `[Gambar: ${t.href}]`,
            font: FONT_SANS,
            size: 20,
            italics: true,
            color: COLOR_MUTED
          })
        )
        break
      }
      case 'br': {
        out.push(new TextRun({ break: 1 }))
        break
      }
      case 'escape': {
        const t = token as Tokens.Escape
        out.push(
          new TextRun({
            text: t.text,
            font: FONT_SANS,
            size: 21,
            color: style.color ?? COLOR_TEXT
          })
        )
        break
      }
      default: {
        if ('text' in token && typeof token.text === 'string') {
          out.push(
            new TextRun({
              text: normalizeWikilinks(token.text),
              font: FONT_SANS,
              size: 21,
              color: style.color ?? COLOR_TEXT
            })
          )
        }
        break
      }
    }
  }

  return out
}

function headingLevelFor(depth: number) {
  switch (depth) {
    case 1:
      return HeadingLevel.HEADING_1
    case 2:
      return HeadingLevel.HEADING_2
    case 3:
      return HeadingLevel.HEADING_3
    case 4:
      return HeadingLevel.HEADING_4
    case 5:
      return HeadingLevel.HEADING_5
    default:
      return HeadingLevel.HEADING_6
  }
}

function buildCodeBlockParagraphs(code: string, lang?: string): Paragraph[] {
  const paragraphs: Paragraph[] = []
  const lines = code.replace(/\r\n/g, '\n').split('\n')

  if (lang?.trim()) {
    paragraphs.push(
      new Paragraph({
        spacing: { before: 120, after: 0 },
        indent: { left: 160, right: 160 },
        shading: { type: ShadingType.CLEAR, fill: 'E4E4E7' },
        border: {
          top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
          left: { style: BorderStyle.SINGLE, size: 12, color: COLOR_ACCENT },
          right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER }
        },
        children: [
          new TextRun({
            text: lang.trim().toUpperCase(),
            font: FONT_MONO,
            size: 16,
            bold: true,
            color: COLOR_MUTED
          })
        ]
      })
    )
  }

  lines.forEach((line, idx) => {
    const isFirst = idx === 0 && !lang?.trim()
    const isLast = idx === lines.length - 1
    paragraphs.push(
      new Paragraph({
        spacing: {
          before: isFirst ? 120 : 0,
          after: isLast ? 140 : 0,
          line: 250
        },
        indent: { left: 160, right: 160 },
        shading: { type: ShadingType.CLEAR, fill: COLOR_CODE_BG },
        border: {
          top: isFirst ? { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER } : undefined,
          bottom: isLast ? { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER } : undefined,
          left: { style: BorderStyle.SINGLE, size: 12, color: COLOR_ACCENT },
          right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER }
        },
        children: [
          new TextRun({
            text: line.length > 0 ? line : ' ',
            font: FONT_MONO,
            size: 18,
            color: COLOR_TEXT
          })
        ]
      })
    )
  })

  return paragraphs
}

function buildTable(token: Tokens.Table): Table {
  const columnCount = Math.max(1, token.header.length)
  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER }
  }

  const headerRow = new TableRow({
    tableHeader: true,
    children: token.header.map(
      (cell) =>
        new TableCell({
          borders: cellBorder,
          shading: { type: ShadingType.CLEAR, fill: COLOR_TABLE_HEAD },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          width: { size: Math.floor(100 / columnCount), type: WidthType.PERCENTAGE },
          children: [
            new Paragraph({
              spacing: { before: 0, after: 0 },
              alignment:
                token.align[token.header.indexOf(cell)] === 'center'
                  ? AlignmentType.CENTER
                  : token.align[token.header.indexOf(cell)] === 'right'
                    ? AlignmentType.RIGHT
                    : AlignmentType.LEFT,
              children: buildInlineRuns(cell.tokens, { bold: true })
            })
          ]
        })
    )
  })

  const bodyRows = token.rows.map(
    (row) =>
      new TableRow({
        children: row.map(
          (cell, colIdx) =>
            new TableCell({
              borders: cellBorder,
              margins: { top: 70, bottom: 70, left: 120, right: 120 },
              width: { size: Math.floor(100 / columnCount), type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0 },
                  alignment:
                    token.align[colIdx] === 'center'
                      ? AlignmentType.CENTER
                      : token.align[colIdx] === 'right'
                        ? AlignmentType.RIGHT
                        : AlignmentType.LEFT,
                  children: buildInlineRuns(cell.tokens)
                })
              ]
            })
        )
      })
  )

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows]
  })
}

function buildListItems(list: Tokens.List, level = 0): Paragraph[] {
  const out: Paragraph[] = []
  const startNum = typeof list.start === 'number' ? list.start : 1

  list.items.forEach((item, idx) => {
    const marker = item.task
      ? item.checked
        ? '[x] '
        : '[ ] '
      : list.ordered
        ? `${startNum + idx}. `
        : '• '
    const firstBlock = item.tokens[0]
    const inlineTokens =
      firstBlock && 'tokens' in firstBlock && Array.isArray(firstBlock.tokens)
        ? (firstBlock.tokens as Token[])
        : []

    out.push(
      new Paragraph({
        spacing: { before: 40, after: 40, line: 276 },
        indent: { left: 360 + level * 320, hanging: 200 },
        children: [
          new TextRun({
            text: marker,
            font: item.task ? FONT_MONO : FONT_SANS,
            size: item.task ? 19 : 21,
            bold: list.ordered || item.task,
            color: item.task && item.checked ? COLOR_ACCENT : COLOR_TEXT
          }),
          ...buildInlineRuns(inlineTokens)
        ]
      })
    )

    for (const nested of item.tokens.slice(1)) {
      if (nested.type === 'list') {
        out.push(...buildListItems(nested as Tokens.List, level + 1))
      } else if (nested.type === 'code') {
        const c = nested as Tokens.Code
        out.push(...buildCodeBlockParagraphs(c.text, c.lang))
      } else if (nested.type === 'paragraph' || nested.type === 'text') {
        const t = nested as Tokens.Paragraph | Tokens.Text
        out.push(
          new Paragraph({
            spacing: { before: 30, after: 40 },
            indent: { left: 360 + level * 320 },
            children: buildInlineRuns(t.tokens)
          })
        )
      }
    }
  })

  return out
}

function buildQuoteParagraphs(quote: Tokens.Blockquote): Paragraph[] {
  const out: Paragraph[] = []
  for (const token of quote.tokens) {
    if (token.type === 'paragraph' || token.type === 'text') {
      const t = token as Tokens.Paragraph | Tokens.Text
      out.push(
        new Paragraph({
          spacing: { before: 60, after: 60, line: 276 },
          indent: { left: 240, right: 160 },
          shading: { type: ShadingType.CLEAR, fill: COLOR_QUOTE_BG },
          border: {
            left: { style: BorderStyle.SINGLE, size: 18, color: COLOR_ACCENT }
          },
          children: buildInlineRuns(t.tokens, { italics: true, color: COLOR_MUTED })
        })
      )
    } else if (token.type === 'blockquote') {
      out.push(...buildQuoteParagraphs(token as Tokens.Blockquote))
    } else if (token.type === 'code') {
      const c = token as Tokens.Code
      out.push(...buildCodeBlockParagraphs(c.text, c.lang))
    }
  }
  return out
}

export async function convertDocToDocx(doc: DocDocument): Promise<Buffer> {
  const cleaned = stripContainerDirectives(doc.body)
  const tokens = marked.lexer(cleaned, { gfm: true, breaks: false })
  const children: Array<Paragraph | Table> = []

  // Document header (title, description, tags)
  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { before: 0, after: doc.meta.description ? 80 : 180 },
      children: [
        new TextRun({
          text: doc.meta.title,
          font: FONT_SANS,
          size: 40,
          bold: true,
          color: COLOR_TEXT
        })
      ]
    })
  )

  if (doc.meta.description) {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 120 },
        children: [
          new TextRun({
            text: doc.meta.description,
            font: FONT_SANS,
            size: 22,
            italics: true,
            color: COLOR_MUTED
          })
        ]
      })
    )
  }

  if (doc.meta.tags?.length) {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 200 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER }
        },
        children: [
          new TextRun({
            text: `Tags: ${doc.meta.tags.map((t) => `#${t}`).join('  ')}`,
            font: FONT_SANS,
            size: 18,
            color: COLOR_ACCENT
          })
        ]
      })
    )
  } else {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 160 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER }
        },
        children: []
      })
    )
  }

  for (const token of tokens) {
    switch (token.type) {
      case 'heading': {
        const h = token as Tokens.Heading
        // Skip duplicate H1 that matches frontmatter title at the very top
        if (
          h.depth === 1 &&
          h.text.trim().toLowerCase() === doc.meta.title.trim().toLowerCase() &&
          children.length <= 3
        ) {
          break
        }
        children.push(
          new Paragraph({
            heading: headingLevelFor(h.depth),
            spacing: {
              before: h.depth <= 2 ? 260 : 180,
              after: 90
            },
            children: buildInlineRuns(h.tokens, { bold: true, color: COLOR_TEXT })
          })
        )
        break
      }
      case 'paragraph': {
        const p = token as Tokens.Paragraph
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 100, line: 280 },
            children: buildInlineRuns(p.tokens)
          })
        )
        break
      }
      case 'code': {
        const c = token as Tokens.Code
        children.push(...buildCodeBlockParagraphs(c.text, c.lang))
        break
      }
      case 'list': {
        children.push(...buildListItems(token as Tokens.List))
        break
      }
      case 'blockquote': {
        children.push(...buildQuoteParagraphs(token as Tokens.Blockquote))
        break
      }
      case 'table': {
        children.push(buildTable(token as Tokens.Table))
        children.push(new Paragraph({ spacing: { before: 0, after: 120 }, children: [] }))
        break
      }
      case 'hr': {
        children.push(
          new Paragraph({
            spacing: { before: 140, after: 140 },
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER }
            },
            children: []
          })
        )
        break
      }
      case 'space':
        break
      default: {
        if ('text' in token && typeof token.text === 'string' && token.text.trim()) {
          children.push(
            new Paragraph({
              spacing: { before: 60, after: 80 },
              children: [
                new TextRun({
                  text: normalizeWikilinks(token.text.trim()),
                  font: FONT_SANS,
                  size: 21,
                  color: COLOR_TEXT
                })
              ]
            })
          )
        }
        break
      }
    }
  }

  const document = new Document({
    title: doc.meta.title,
    description: doc.meta.description || undefined,
    creator: '.docvelt',
    styles: {
      default: {
        document: {
          run: {
            font: FONT_SANS,
            size: 21,
            color: COLOR_TEXT
          }
        }
      }
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1100,
              right: 1100,
              bottom: 1100,
              left: 1100
            }
          }
        },
        children
      }
    ]
  })

  return Buffer.from(await Packer.toBuffer(document))
}

export function sanitizeDocxFilename(rawTitle: string, fallbackSlug: string): string {
  const base = (rawTitle || fallbackSlug.split('/').pop() || 'dokumen')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
  return `${base || 'dokumen'}.docx`
}
