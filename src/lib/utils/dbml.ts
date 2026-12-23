export interface DbmlColumn {
  name: string
  type: string
  pk: boolean
  fk: boolean
  unique: boolean
  notNull: boolean
}

export interface DbmlTable {
  name: string
  columns: DbmlColumn[]
}

export interface DbmlRef {
  id: string
  sourceTable: string
  sourceColumn: string
  targetTable: string
  targetColumn: string
  relation: '1:1' | '1:N' | 'N:1' | 'N:M'
}

export interface DbmlSchema {
  tables: DbmlTable[]
  refs: DbmlRef[]
}

interface RawEndpoint {
  tableName: string
  fieldNames: string[]
  relation: string
}

interface RawRef {
  name?: string
  endpoints: RawEndpoint[]
}

interface RawField {
  name: string
  type?: { type_name?: string }
  pk?: boolean
  unique?: boolean
  not_null?: boolean
}

interface RawTable {
  name: string
  fields: RawField[]
}

interface RawSchema {
  tables: RawTable[]
  refs: RawRef[]
}

function mapRelation(r1: string, r2: string): '1:1' | '1:N' | 'N:1' | 'N:M' {
  if (r1 === '1' && r2 === '1') return '1:1'
  if (r1 === '1' && r2 === '*') return '1:N'
  if (r1 === '*' && r2 === '1') return 'N:1'
  return 'N:M'
}

function sanitizeMermaidId(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_')
}

const dbmlSchemaCache = new Map<string, DbmlSchema>()

/**
 * Parses DBML source using lazily imported `@dbml/core` with in-memory caching.
 */
export async function parseDbmlSchema(source: string): Promise<DbmlSchema> {
  const key = source.trim()
  const cached = dbmlSchemaCache.get(key)
  if (cached) return cached

  const { Parser } = await import('@dbml/core')
  const parser = new Parser()
  const database = parser.parse(key, 'dbml')
  const rawSchemas = (database.schemas ?? []) as unknown as RawSchema[]

  const fkSet = new Set<string>()
  const refs: DbmlRef[] = []

  let refIndex = 0
  for (const schema of rawSchemas) {
    for (const ref of schema.refs ?? []) {
      const [epA, epB] = ref.endpoints ?? []
      if (!epA || !epB) continue
      const sourceCol = epA.fieldNames?.[0] ?? ''
      const targetCol = epB.fieldNames?.[0] ?? ''
      if (sourceCol) fkSet.add(`${epA.tableName}.${sourceCol}`)
      refs.push({
        id: ref.name || `ref-${refIndex++}`,
        sourceTable: epA.tableName,
        sourceColumn: sourceCol,
        targetTable: epB.tableName,
        targetColumn: targetCol,
        relation: mapRelation(epA.relation, epB.relation)
      })
    }
  }

  const tables: DbmlTable[] = []
  for (const schema of rawSchemas) {
    for (const table of schema.tables ?? []) {
      tables.push({
        name: table.name,
        columns: (table.fields ?? []).map((f) => ({
          name: f.name,
          type: f.type?.type_name ?? 'unknown',
          pk: Boolean(f.pk),
          fk: fkSet.has(`${table.name}.${f.name}`),
          unique: Boolean(f.unique),
          notNull: Boolean(f.not_null)
        }))
      })
    }
  }

  const result = { tables, refs }
  dbmlSchemaCache.set(key, result)
  return result
}

/**
 * Converts a parsed DBML schema into Mermaid `erDiagram` syntax
 * so inline previews, dark/light themes, lightbox vector zoom,
 * and SVG/PNG exports work seamlessly out of the box.
 */
export function dbmlSchemaToMermaid(schema: DbmlSchema): string {
  const lines: string[] = ['erDiagram']

  for (const table of schema.tables) {
    const safeName = sanitizeMermaidId(table.name)
    lines.push(`  ${safeName} {`)
    for (const col of table.columns) {
      const safeType = sanitizeMermaidId(col.type || 'string')
      const safeCol = sanitizeMermaidId(col.name)
      const tags: string[] = []
      if (col.pk) tags.push('PK')
      else if (col.fk) tags.push('FK')
      else if (col.unique) tags.push('UK')
      const tagStr = tags.length > 0 ? ` ${tags.join(',')}` : ''
      lines.push(`    ${safeType} ${safeCol}${tagStr}`)
    }
    lines.push('  }')
  }

  for (const ref of schema.refs) {
    const left = sanitizeMermaidId(ref.sourceTable)
    const right = sanitizeMermaidId(ref.targetTable)
    let connector = '}o--o{'
    if (ref.relation === '1:1') connector = '||--||'
    else if (ref.relation === '1:N') connector = '||--o{'
    else if (ref.relation === 'N:1') connector = '}o--||'
    const label = ref.sourceColumn || 'rel'
    lines.push(`  ${left} ${connector} ${right} : "${label}"`)
  }

  return lines.join('\n')
}
