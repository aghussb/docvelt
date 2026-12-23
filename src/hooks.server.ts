import type { Handle } from '@sveltejs/kit/hooks'

export const handle: Handle = async ({ event, resolve }) => {
  const themeCookie = event.cookies.get('docvelt_theme')
  const themeClass = themeCookie === 'dark' ? 'dark' : ''
  event.locals.theme = themeCookie === 'dark' ? 'dark' : 'light'
  event.locals.sidebarCollapsed = event.cookies.get('docvelt_preview_wide') === '1'

  const response = await resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%docvelt.theme%', themeClass)
  })

  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  return response
}
