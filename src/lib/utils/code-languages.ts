export interface CodeLangOption {
  id: string
  label: string
  icon?: string
  aliases: string[]
}

/**
 * Single Source of Truth (SSOT) for programming languages across
 * CodeBlockModal, CodeGroupModal, and Markdown code block/tab icon resolution.
 */
export const CODE_LANGUAGES: CodeLangOption[] = [
  { id: 'ts', label: 'TypeScript', icon: 'ts', aliases: ['typescript', 'ts', 'mts', 'tsx'] },
  { id: 'js', label: 'JavaScript', icon: 'js', aliases: ['javascript', 'js', 'mjs', 'cjs', 'jsx'] },
  { id: 'svelte', label: 'Svelte', icon: 'svelte', aliases: ['svelte'] },
  { id: 'vue', label: 'Vue', icon: 'vue', aliases: ['vue'] },
  { id: 'html', label: 'HTML', icon: 'html', aliases: ['html', 'htm'] },
  { id: 'css', label: 'CSS', icon: 'css', aliases: ['css'] },
  { id: 'scss', label: 'SCSS', icon: 'scss', aliases: ['scss', 'sass'] },
  { id: 'json', label: 'JSON', icon: 'json', aliases: ['json', 'jsonc'] },
  {
    id: 'bash',
    label: 'Bash / Shell',
    icon: 'sh',
    aliases: ['bash', 'sh', 'shell', 'zsh', 'console', 'terminal']
  },
  { id: 'python', label: 'Python', icon: 'py', aliases: ['python', 'py'] },
  { id: 'php', label: 'PHP', icon: 'php', aliases: ['php'] },
  { id: 'go', label: 'Go', icon: 'go', aliases: ['go', 'golang'] },
  { id: 'rust', label: 'Rust', icon: 'rs', aliases: ['rust', 'rs'] },
  { id: 'sql', label: 'SQL', icon: 'sql', aliases: ['sql', 'postgres', 'mysql', 'sqlite'] },
  { id: 'prisma', label: 'Prisma', icon: 'prisma', aliases: ['prisma'] },
  { id: 'yaml', label: 'YAML', icon: 'yaml', aliases: ['yaml', 'yml'] },
  { id: 'toml', label: 'TOML', icon: 'toml', aliases: ['toml'] },
  { id: 'md', label: 'Markdown', icon: 'md', aliases: ['markdown', 'md', 'mdx'] },
  { id: 'java', label: 'Java', icon: 'java', aliases: ['java'] },
  { id: 'csharp', label: 'C#', icon: 'cs', aliases: ['csharp', 'cs', 'c#'] },
  { id: 'cpp', label: 'C++', icon: 'cpp', aliases: ['cpp', 'c++', 'c'] },
  { id: 'kotlin', label: 'Kotlin', icon: 'kt', aliases: ['kotlin', 'kt'] },
  { id: 'swift', label: 'Swift', icon: 'swift', aliases: ['swift'] },
  { id: 'ruby', label: 'Ruby', icon: 'rb', aliases: ['ruby', 'rb'] },
  { id: 'dockerfile', label: 'Dockerfile', icon: 'docker', aliases: ['docker', 'dockerfile'] },
  { id: 'graphql', label: 'GraphQL', icon: 'graphql', aliases: ['graphql', 'gql'] },
  { id: 'xml', label: 'XML', icon: 'xml', aliases: ['xml'] },
  { id: 'diff', label: 'Diff', icon: 'diff', aliases: ['diff', 'patch'] },
  { id: 'text', label: 'Plain Text', icon: 'txt', aliases: ['text', 'txt', 'plain'] }
]

export function findCodeLang(langId: string): CodeLangOption {
  const needle = (langId ?? '').trim().toLowerCase()
  return (
    CODE_LANGUAGES.find((l) => l.id === needle || l.aliases.includes(needle)) ??
    CODE_LANGUAGES[CODE_LANGUAGES.length - 1]
  )
}

/**
 * Resolves the icon suffix (e.g. `'ts'`, `'java'`, `'docker'`) for a code block or tab.
 * Returns `null` if no matching icon exists.
 */
export function resolveCodeLangIconKey(langId: string, labelOrFilename = ''): string | null {
  const l = (langId ?? '').trim().toLowerCase()
  const lbl = (labelOrFilename ?? '').trim().toLowerCase()
  const combined = `${l} ${lbl}`

  if (lbl.includes('npm') || lbl.includes('pnpm') || lbl.includes('yarn')) return 'npm'
  if (
    lbl.endsWith('.mts') ||
    lbl.endsWith('.ts') ||
    lbl.endsWith('.tsx') ||
    lbl.includes('typescript')
  )
    return 'ts'
  if (lbl.endsWith('.mjs')) return 'mjs'
  if (lbl.endsWith('.cjs')) return 'cjs'
  if (lbl.endsWith('.js') || lbl.endsWith('.jsx') || lbl.includes('javascript')) return 'js'
  if (lbl.endsWith('.svelte')) return 'svelte'
  if (lbl.endsWith('.vue')) return 'vue'
  if (lbl.endsWith('.html') || lbl.endsWith('.htm')) return 'html'
  if (lbl.endsWith('.scss')) return 'scss'
  if (lbl.endsWith('.css')) return 'css'
  if (lbl.endsWith('.json') || lbl.endsWith('.jsonc')) return 'json'
  if (lbl.endsWith('.sh') || lbl.endsWith('.bash') || lbl.endsWith('.zsh') || lbl.includes('bash'))
    return 'sh'
  if (lbl.endsWith('.py') || lbl.includes('python')) return 'py'
  if (lbl.endsWith('.php')) return 'php'
  if (lbl.endsWith('.go')) return 'go'
  if (lbl.endsWith('.rs') || lbl.includes('rust')) return 'rs'
  if (lbl.endsWith('.sql')) return 'sql'
  if (lbl.endsWith('.prisma')) return 'prisma'
  if (lbl.endsWith('.yml') || lbl.endsWith('.yaml')) return 'yaml'
  if (lbl.endsWith('.toml')) return 'toml'
  if (lbl.endsWith('.mdx')) return 'mdx'
  if (lbl.endsWith('.md')) return 'md'
  if (lbl.endsWith('.java')) return 'java'
  if (lbl.endsWith('.cs')) return 'cs'
  if (lbl.endsWith('.cpp') || lbl.endsWith('.cc') || lbl.endsWith('.h')) return 'cpp'
  if (lbl.endsWith('.kt') || lbl.endsWith('.kts')) return 'kt'
  if (lbl.endsWith('.swift')) return 'swift'
  if (lbl.endsWith('.rb')) return 'rb'
  if (lbl.endsWith('.xml')) return 'xml'
  if (lbl.endsWith('.graphql') || lbl.endsWith('.gql')) return 'graphql'
  if (combined.includes('dockerfile')) return 'docker'

  const match = CODE_LANGUAGES.find((entry) => entry.id === l || entry.aliases.includes(l))
  return match?.icon ?? null
}
