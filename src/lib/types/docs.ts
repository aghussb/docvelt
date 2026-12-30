export interface DocMeta {
  title: string
  description: string
  order: number
  tags?: string[]
  icon?: string
  color?: string
}

export interface DocHeading {
  id: string
  text: string
  depth: number
}

export interface DocNode {
  name: string
  title: string
  slug: string
  order: number
  isDirectory: boolean
  hasIndex?: boolean
  children: DocNode[]
}

export interface DocDocument {
  slug: string
  filePath: string
  meta: DocMeta
  raw: string
  body: string
  html: string
  headings: DocHeading[]
  updatedAt: string
}

export interface DocCollection {
  id: string
  title: string
  description: string
  icon?: string
  color?: string
  pageCount: number
  href: string
}

export interface DocListItem {
  slug: string
  title: string
  description: string
  excerpt: string
  tags?: string[]
}

export interface DocGraphNode {
  id: string
  title: string
  collection: string
  href: string
  degree: number
  isCollection?: boolean
}

export interface DocGraphEdge {
  source: string
  target: string
  type: 'wiki' | 'relative' | 'structure'
}

export interface DocGraphTreeNode {
  name: string
  slug?: string
  collection?: string
  href?: string
  children?: DocGraphTreeNode[]
}

export interface DocGraphData {
  nodes: DocGraphNode[]
  edges: DocGraphEdge[]
  categories: Array<{ id: string; name: string }>
  treeRoot: DocGraphTreeNode
}
