export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function normalizeDocSlug(rawSlug: string): string {
  return rawSlug
    .replace(/\\/g, '/')
    .split('/')
    .map((segment) => slugify(segment))
    .filter(Boolean)
    .join('/')
}

export function titleFromSlug(slug: string): string {
  const last = slug.split('/').filter(Boolean).pop() ?? 'index'
  if (last === 'index') return 'Beranda'
  return last
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ')
}
