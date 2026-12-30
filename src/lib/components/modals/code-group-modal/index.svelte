<script lang="ts">
  import { untrack } from 'svelte'
  import { Compartment, EditorState } from '@codemirror/state'
  import { EditorView } from '@codemirror/view'
  import { languages } from '@codemirror/language-data'
  import { oneDark } from '@codemirror/theme-one-dark'
  import { basicSetup } from 'codemirror'
  import { onClickOutside } from 'runed'
  import { fade, scale } from 'svelte/transition'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideLayers from '$lib/components/icons/lucide/LucideLayers.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { cn } from '$lib/utils/cn'
  import { attachHorizontalDragScroll } from '$lib/utils/drag-scroll'
  import { CODE_LANGUAGES, findCodeLang, resolveCodeLangIconKey } from '$lib/utils/code-languages'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  interface CodeTabDraft {
    id: string
    label: string
    lang: string
    code: string
  }

  function resolveTabIcon(langId: string, rawLabel: string): string | null {
    const key = resolveCodeLangIconKey(langId, rawLabel)
    return key ? `ext-${key}` : null
  }

  let {
    open = false,
    initialTabs = null,
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialTabs?: Array<{ label: string; lang: string; code: string }> | null
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  function makeTab(label: string, lang: string, code = ''): CodeTabDraft {
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      lang,
      code
    }
  }

  let tabs = $state<CodeTabDraft[]>([
    makeTab('npm', 'bash', 'npm install'),
    makeTab('pnpm', 'bash', 'pnpm add')
  ])
  let activeId = $state<string>('')
  let langComboOpen = $state(false)
  let langQuery = $state('')
  let langComboEl = $state<HTMLElement>()
  let editorHostEl = $state<HTMLElement>()
  let cmView: EditorView | null = null
  const langCompartment = new Compartment()
  const themeCompartment = new Compartment()

  const activeTab = $derived(tabs.find((t) => t.id === activeId) ?? tabs[0])
  const selectedLangObj = $derived(findCodeLang(activeTab?.lang ?? 'ts'))
  const filteredLangs = $derived.by(() => {
    const q = langQuery.trim()
    if (!q) return CODE_LANGUAGES
    return fuzzyFilter(CODE_LANGUAGES, q, (l) => `${l.label} ${l.id} ${l.aliases.join(' ')}`)
  })

  onClickOutside(
    () => langComboEl,
    () => {
      if (langComboOpen) langComboOpen = false
    }
  )

  let wasOpen = false
  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true
      if (initialTabs && initialTabs.length > 0) {
        tabs = initialTabs.map((t) => makeTab(t.label, t.lang, t.code))
      } else {
        tabs = [makeTab('npm', 'bash', 'npm install'), makeTab('pnpm', 'bash', 'pnpm add')]
      }
      activeId = tabs[0]?.id ?? ''
    } else if (!open && wasOpen) {
      wasOpen = false
      langComboOpen = false
      langQuery = ''
    }
  })

  function buildThemeExtension(isDark: boolean) {
    if (isDark) {
      return [
        oneDark,
        EditorView.theme(
          {
            '&': { backgroundColor: '#0c0c0d', color: '#d4d4d8' },
            '.cm-scroller': { backgroundColor: '#0c0c0d', padding: '0' },
            '.cm-gutters': {
              backgroundColor: '#0c0c0d',
              color: '#52525b',
              borderRight: '1px solid #222225'
            },
            '.cm-activeLine': { backgroundColor: 'rgba(255, 255, 255, 0.03)' },
            '.cm-activeLineGutter': {
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              color: '#a1a1aa'
            },
            '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#ff6b3d' }
          },
          { dark: true }
        )
      ]
    }
    return EditorView.theme({
      '&': { backgroundColor: '#ffffff', color: '#18181b' },
      '.cm-scroller': { backgroundColor: '#ffffff', padding: '0' },
      '.cm-gutters': {
        backgroundColor: '#f4f4f5',
        color: '#71717a',
        borderRight: '1px solid #e4e4e7'
      },
      '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#ea580c' }
    })
  }

  async function resolveLanguageExtension(langId: string) {
    if (langId === 'text') return []
    const needle = langId.toLowerCase()
    const desc =
      languages.find(
        (d) => d.name.toLowerCase() === needle || d.alias.some((a) => a.toLowerCase() === needle)
      ) ??
      languages.find((d) => d.name.toLowerCase().includes(needle)) ??
      null
    if (!desc) return []
    try {
      return await desc.load()
    } catch {
      return []
    }
  }

  // Mount CodeMirror once per modal open
  $effect(() => {
    if (!open || !editorHostEl) {
      if (cmView) {
        cmView.destroy()
        cmView = null
      }
      return
    }
    const host = editorHostEl
    const isDark = untrack(() => themeStore.mode === 'dark')
    const initialDoc = untrack(() => activeTab?.code ?? '')
    const view = new EditorView({
      state: EditorState.create({
        doc: initialDoc,
        extensions: [
          basicSetup,
          langCompartment.of([]),
          themeCompartment.of(buildThemeExtension(isDark)),
          EditorView.lineWrapping,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              const nextVal = update.state.doc.toString()
              const currentId = activeId
              const idx = tabs.findIndex((t) => t.id === currentId)
              if (idx !== -1) tabs[idx].code = nextVal
            }
          }),
          EditorView.theme({
            '&': { height: 'auto', minHeight: '100%', fontSize: '13.5px' },
            '.cm-scroller': {
              overflow: 'visible',
              padding: '0',
              fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
              lineHeight: '1.6'
            },
            '.cm-content': { padding: '0' },
            '.cm-gutters': { paddingTop: '0', paddingBottom: '0' }
          })
        ]
      }),
      parent: host
    })
    cmView = view
    return () => {
      view.destroy()
      cmView = null
    }
  })

  // Switch editor buffer & language when active tab changes
  $effect(() => {
    if (!open || !cmView || !activeTab) return
    const nextDoc = activeTab.code
    const nextLang = activeTab.lang
    if (cmView.state.doc.toString() !== nextDoc) {
      cmView.dispatch({
        changes: { from: 0, to: cmView.state.doc.length, insert: nextDoc }
      })
    }
    let cancelled = false
    void resolveLanguageExtension(nextLang).then((ext) => {
      if (!cancelled && cmView) {
        cmView.dispatch({ effects: langCompartment.reconfigure(ext) })
      }
    })
    return () => {
      cancelled = true
    }
  })

  $effect(() => {
    if (!open || !cmView) return
    const isDark = themeStore.mode === 'dark'
    cmView.dispatch({ effects: themeCompartment.reconfigure(buildThemeExtension(isDark)) })
  })

  function addTab() {
    const t = makeTab(`Tab ${tabs.length + 1}`, 'ts', '')
    tabs = [...tabs, t]
    activeId = t.id
  }

  function removeTab(id: string) {
    if (tabs.length <= 1) return
    const next = tabs.filter((t) => t.id !== id)
    tabs = next
    if (activeId === id) activeId = next[0]?.id ?? ''
  }

  function selectTabLang(langId: string) {
    if (!activeTab) return
    const idx = tabs.findIndex((t) => t.id === activeTab.id)
    if (idx !== -1) tabs[idx].lang = langId
    langComboOpen = false
  }

  function handleInsert() {
    const blocks = tabs
      .map((t) => {
        const lbl = t.label.trim() || t.lang
        const body = t.code.replace(/\n$/, '')
        return `\`\`\`${t.lang} [${lbl}]\n${body}\n\`\`\``
      })
      .join('\n\n')
    const snippet = isEditing ? `::code-group\n${blocks}\n::` : `\n::code-group\n${blocks}\n::\n`
    onInsert(snippet)
    onClose()
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (open && e.key === 'Escape' && !langComboOpen) {
      e.preventDefault()
      onClose()
    }
  }}
/>

{#if open}
  <div
    transition:fade={{ duration: 140 }}
    role="dialog"
    aria-modal="true"
    aria-label="Buat Code Group Tabs"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2.5 backdrop-blur-xs sm:p-5"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape' && !langComboOpen) onClose()
    }}
  >
    <div
      transition:scale={{ duration: 150, start: 0.96 }}
      class="flex h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-3.5 shadow-2xl sm:h-[86dvh] sm:w-[95vw] sm:p-5"
    >
      <!-- Header -->
      <div class="mb-3 flex shrink-0 items-center justify-between sm:mb-4">
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideLayers class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Code Group Tabs' : 'Buat Code Group Tabs'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Tambahkan beberapa tab kode bergaya <code>::code-group</code> (1:1 dengan preview)
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal code group"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <!-- Active Tab Controls -->
      {#if activeTab}
        <div class="mb-3 grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="block">
            <span
              class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Label Tab
            </span>
            <input
              type="text"
              value={activeTab.label}
              oninput={(e) => {
                const idx = tabs.findIndex((t) => t.id === activeTab.id)
                if (idx !== -1) tabs[idx].label = (e.currentTarget as HTMLInputElement).value
              }}
              placeholder="contoh: TypeScript"
              class="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg focus:border-accent-strong focus:outline-none"
            />
          </label>

          <!-- Searchable Language Combobox (same as CodeBlockModal) -->
          <div bind:this={langComboEl} class="relative">
            <span
              class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Bahasa Pemrograman
            </span>
            <button
              type="button"
              aria-expanded={langComboOpen}
              aria-haspopup="listbox"
              onclick={() => {
                langComboOpen = !langComboOpen
                if (langComboOpen) langQuery = ''
              }}
              class="flex h-9 w-full cursor-pointer items-center justify-between rounded-lg border border-border bg-bg px-3 text-xs text-fg transition-colors hover:border-border-strong focus:border-accent-strong focus:outline-none"
            >
              <span class="flex items-center gap-2 truncate">
                {#if selectedLangObj.icon}
                  <span class={cn('doc-ft-icon size-4 shrink-0', `ext-${selectedLangObj.icon}`)}
                  ></span>
                {/if}
                <span class="font-semibold">{selectedLangObj.label}</span>
                <span class="font-mono text-[10px] text-fg-subtle">{selectedLangObj.id}</span>
              </span>
              <LucideChevronDown class="size-3.5 shrink-0 text-fg-subtle" />
            </button>

            {#if langComboOpen}
              <div
                transition:scale={{ duration: 110, start: 0.97 }}
                role="listbox"
                aria-label="Pilih bahasa pemrograman"
                class="absolute top-full left-0 z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-border-strong bg-bg-elevated p-1.5 shadow-2xl"
              >
                <div class="relative mb-1.5 flex items-center">
                  <LucideSearch
                    class="pointer-events-none absolute left-2 size-3.5 text-fg-subtle"
                  />
                  <input
                    type="text"
                    placeholder="Cari bahasa..."
                    bind:value={langQuery}
                    onkeydown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation()
                        langComboOpen = false
                      } else if (e.key === 'Enter' && filteredLangs[0]) {
                        e.preventDefault()
                        selectTabLang(filteredLangs[0].id)
                      }
                    }}
                    class="h-7 w-full rounded-md border border-border bg-bg pr-2 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
                  />
                </div>

                {#if filteredLangs.length === 0}
                  <p class="px-2 py-3 text-center text-xs text-fg-subtle">Bahasa tidak ditemukan</p>
                {:else}
                  <UIScrollArea class="max-h-56">
                    <div class="space-y-0.5">
                      {#each filteredLangs as lang (lang.id)}
                        <button
                          type="button"
                          role="option"
                          aria-selected={activeTab.lang === lang.id}
                          onclick={() => selectTabLang(lang.id)}
                          class={cn(
                            'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors',
                            activeTab.lang === lang.id
                              ? 'bg-accent-soft text-accent-strong'
                              : 'text-fg hover:bg-bg-muted'
                          )}
                        >
                          <span class="flex items-center gap-2 truncate">
                            {#if lang.icon}
                              <span class={cn('doc-ft-icon size-3.5 shrink-0', `ext-${lang.icon}`)}
                              ></span>
                            {/if}
                            <span class="font-medium">{lang.label}</span>
                            <span class="font-mono text-[10px] opacity-65">{lang.id}</span>
                          </span>
                          {#if activeTab.lang === lang.id}
                            <LucideCheck class="size-3.5 shrink-0" />
                          {/if}
                        </button>
                      {/each}
                    </div>
                  </UIScrollArea>
                {/if}
              </div>
            {/if}
          </div>
        </div>
      {/if}

      <!-- 1:1 Preview Frame with Tabs + CodeMirror -->
      <div class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border">
        <div {@attach attachHorizontalDragScroll} class="doc-code-tabs shrink-0">
          {#each tabs as tab (tab.id)}
            <div class={cn('doc-code-tab group shrink-0', activeTab?.id === tab.id && 'is-active')}>
              <button
                type="button"
                onclick={() => (activeId = tab.id)}
                class="inline-flex cursor-pointer items-center gap-1.5"
              >
                {#if resolveTabIcon(tab.lang, tab.label)}
                  <span
                    aria-hidden="true"
                    class={cn('doc-ft-icon doc-code-tab-icon', resolveTabIcon(tab.lang, tab.label))}
                  ></span>
                {/if}
                <span>{tab.label.trim() || tab.lang}</span>
              </button>
              {#if tabs.length > 1}
                <button
                  type="button"
                  aria-label={`Hapus tab ${tab.label}`}
                  onclick={() => removeTab(tab.id)}
                  class="ml-0.5 cursor-pointer opacity-45 transition-opacity hover:text-rose-400 hover:opacity-100"
                >
                  <LucideTrash2 class="size-3" />
                </button>
              {/if}
            </div>
          {/each}
          <button
            type="button"
            onclick={addTab}
            class="mb-1 ml-1 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-fg-subtle transition-colors hover:bg-bg hover:text-accent-strong"
          >
            <LucidePlus class="size-3" />
            <span>Tab</span>
          </button>
        </div>

        <UIScrollArea class="min-h-0 flex-1">
          <div bind:this={editorHostEl} class="min-h-full"></div>
        </UIScrollArea>
      </div>

      <!-- Footer -->
      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan Code Group'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
