import { env } from 'node:process'

export function isReadOnlyMode(): boolean {
  return env.STATIC_SITE === 'true' || env.READ_ONLY === 'true'
}
