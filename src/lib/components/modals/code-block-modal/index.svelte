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
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideSquareCode from '$lib/components/icons/lucide/LucideSquareCode.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { cn } from '$lib/utils/cn'
  import { CODE_LANGUAGES, findCodeLang, resolveCodeLangIconKey } from '$lib/utils/code-languages'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  function resolveIconClass(langId: string, rawFilename: string): string | null {
    const key = resolveCodeLangIconKey(langId, rawFilename)
    return key ? `ext-${key}` : null
  }

  let {
    open = false,
    initialLang = 'ts',
    initialFilename = '',
    initialCode = '',
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialLang?: string
    initialFilename?: string
    initialCode?: string
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  let selectedLang = $state<string>('ts')
  let filename = $state('')
  let code = $state('')
  let langComboOpen = $state(false)
  let langQuery = $state('')
  let langComboEl = $state<HTMLElement>()
  let editorHostEl = $state<HTMLElement>()

  let cmView: EditorView | null = null
  const langCompartment = new Compartment()
  const themeCompartment = new Compartment()

  const selectedLangObj = $derived(findCodeLang(selectedLang))
  const activeIconClass = $derived(resolveIconClass(selectedLang, filename))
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

  function buildThemeExtension(isDark: boolean) {
    if (isDark) {
      return [
        oneDark,
        EditorView.theme(
          {
            '&': {
              backgroundColor: '#0c0c0d',
              color: '#d4d4d8'
            },
            '.cm-scroller': {
              backgroundColor: '#0c0c0d',
              padding: '0'
            },
            '.cm-gutters': {
              backgroundColor: '#0c0c0d',
              color: '#52525b',
              borderRight: '1px solid #222225'
            },
            '.cm-activeLine': {
              backgroundColor: 'rgba(255, 255, 255, 0.03)'
            },
            '.cm-activeLineGutter': {
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              color: '#a1a1aa'
            },
            '&.cm-focused .cm-selectionBackground, ::selection': {
              backgroundColor: 'rgba(255, 62, 0, 0.22)'
            },
            '.cm-selectionBackground': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)'
            },
            '.cm-cursor, .cm-dropCursor': {
              borderLeftColor: '#ff6b3d'
            }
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
      '.cm-activeLine': {
        backgroundColor: 'rgba(0, 0, 0, 0.025)'
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: '#ea580c'
      }
    })
  }

  // Mount CodeMirror once per modal open (use untrack for initial doc so typing never remounts!)
  $effect(() => {
    if (!open || !editorHostEl) {
      if (cmView) {
        cmView.destroy()
        cmView = null
      }
      return
    }

    const host = editorHostEl
    const initialDoc = untrack(() => code)
    const isDark = untrack(() => themeStore.mode === 'dark')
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
              code = update.state.doc.toString()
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
    queueMicrotask(() => view.focus())

    return () => {
      view.destroy()
      cmView = null
    }
  })

  // Dynamically switch syntax highlight language when combobox selection changes
  $effect(() => {
    if (!open || !cmView) return
    const langId = selectedLang
    let cancelled = false
    void resolveLanguageExtension(langId).then((ext) => {
      if (!cancelled && cmView) {
        cmView.dispatch({
          effects: langCompartment.reconfigure(ext)
        })
      }
    })
    return () => {
      cancelled = true
    }
  })

  // Sync CodeMirror theme with app dark/light mode
  $effect(() => {
    if (!open || !cmView) return
    const isDark = themeStore.mode === 'dark'
    cmView.dispatch({
      effects: themeCompartment.reconfigure(buildThemeExtension(isDark))
    })
  })

  $effect(() => {
    if (open) {
      selectedLang = initialLang || 'ts'
      filename = initialFilename || ''
      code = initialCode || ''
    } else {
      langComboOpen = false
      langQuery = ''
    }
  })

  function handleInsert() {
    const label = filename.trim() ? ` [${filename.trim()}]` : ''
    const body = code.length > 0 ? code.replace(/\n$/, '') : ''
    const snippet = isEditing
      ? `\`\`\`${selectedLang}${label}\n${body}\n\`\`\``
      : `\n\`\`\`${selectedLang}${label}\n${body}\n\`\`\`\n`
    onInsert(snippet)
    code = ''
    filename = ''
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
    aria-label="Buat Blok Kode"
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
      class="flex h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-3.5 shadow-2xl sm:h-[88dvh] sm:w-[95vw] sm:p-5"
    >
      <!-- Header -->
      <div class="mb-3 flex shrink-0 items-center justify-between sm:mb-4">
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideSquareCode class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Blok Kode' : 'Buat Blok Kode'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Pilih bahasa untuk syntax highlighting CodeMirror (sama seperti editor utama)
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal blok kode"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <!-- Language Combobox & Optional Filename -->
      <div class="mb-3 grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2">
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
                <LucideSearch class="pointer-events-none absolute left-2 size-3.5 text-fg-subtle" />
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
                      selectedLang = filteredLangs[0].id
                      langComboOpen = false
                    }
                  }}
                  class="h-7 w-full rounded-md border border-border bg-bg pr-2 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
                />
              </div>

              {#if filteredLangs.length === 0}
                <p class="px-2 py-3 text-center text-xs text-fg-subtle">Bahasa tidak ditemukan</p>
              {:else}
                <UIScrollArea class="max-h-60">
                  <div class="space-y-0.5">
                    {#each filteredLangs as lang (lang.id)}
                      <button
                        type="button"
                        role="option"
                        aria-selected={selectedLang === lang.id}
                        onclick={() => {
                          selectedLang = lang.id
                          langComboOpen = false
                        }}
                        class={cn(
                          'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors',
                          selectedLang === lang.id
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
                        {#if selectedLang === lang.id}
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

        <label class="block">
          <span
            class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
          >
            Nama File / Label (opsional)
          </span>
          <input
            type="text"
            bind:value={filename}
            placeholder="contoh: src/utils.ts"
            class="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg placeholder:font-sans placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
          />
        </label>
      </div>

      <!-- Code Block Frame (1:1 DocEditor CodeMirror styling) -->
      <div class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border">
        <div
          class="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-bg-muted/60 px-3 py-1.5"
        >
          <div class="flex min-w-0 items-center gap-2">
            {#if activeIconClass}
              <span aria-hidden="true" class={cn('doc-ft-icon size-3.5 shrink-0', activeIconClass)}
              ></span>
            {/if}
            <span class="truncate font-mono text-xs font-medium text-fg">
              {filename.trim() || selectedLangObj.label}
            </span>
          </div>
          <span class="shrink-0 font-mono text-[10px] text-fg-subtle uppercase">
            {selectedLang}
          </span>
        </div>
        <UIScrollArea class="min-h-0 flex-1">
          <div bind:this={editorHostEl} class="min-h-full"></div>
        </UIScrollArea>
      </div>

      <!-- Footer -->
      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan Kode'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
