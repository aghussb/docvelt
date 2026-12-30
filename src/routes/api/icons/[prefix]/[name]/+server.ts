import type { RequestHandler } from './$types'

const ALLOWED_PREFIXES = new Set(['lucide', 'devicon'])
const ICON_NAME_RE = /^[a-z0-9-]+$/
const svgCache = new Map<string, string>()

export const GET: RequestHandler = async ({ params, fetch }) => {
  const prefix = params.prefix.toLowerCase()
  const rawName = params.name.toLowerCase().replace(/\.svg$/, '')

  if (!ALLOWED_PREFIXES.has(prefix) || !ICON_NAME_RE.test(rawName)) {
    return new Response('Invalid icon identifier', { status: 400 })
  }

  const cacheKey = `${prefix}:${rawName}`
  const cached = svgCache.get(cacheKey)
  if (cached) {
    return new Response(cached, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=604800, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    })
  }

  try {
    const res = await fetch(`https://api.iconify.design/${prefix}/${rawName}.svg`)
    if (!res.ok) {
      return new Response('Icon not found', { status: 404 })
    }
    const svg = await res.text()
    if (!svg.trimStart().startsWith('<svg')) {
      return new Response('Invalid SVG payload', { status: 502 })
    }
    svgCache.set(cacheKey, svg)
    return new Response(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=604800, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    })
  } catch {
    return new Response('Failed to fetch icon', { status: 502 })
  }
}
