import adapterNode from '@sveltejs/adapter-node'
import adapterStatic from '@sveltejs/adapter-static'
import { sveltekit } from '@sveltejs/kit/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const isStaticSite = process.env.STATIC_SITE === 'true'
const rawBase = (process.env.BASE_PATH || '').replace(/\/+$/, '')
const basePath: '' | `/${string}` = rawBase
  ? rawBase.startsWith('/')
    ? (rawBase as `/${string}`)
    : (`/${rawBase}` as `/${string}`)
  : ''

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes('node_modules') ? undefined : true
      },
      alias: {
        $lib: 'src/lib'
      },
      paths: {
        base: isStaticSite ? basePath : ''
      },
      prerender: isStaticSite
        ? {
            handleHttpError: 'warn',
            handleUnseenRoutes: 'ignore'
          }
        : undefined,
      adapter: isStaticSite
        ? adapterStatic({
            pages: 'build',
            assets: 'build',
            fallback: '404.html',
            strict: false
          })
        : adapterNode()
    })
  ]
})
