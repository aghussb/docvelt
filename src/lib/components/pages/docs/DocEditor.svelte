<script lang="ts">
  import { invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { Compartment, EditorState } from '@codemirror/state'
  import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
  import { languages } from '@codemirror/language-data'
  import { oneDark } from '@codemirror/theme-one-dark'
  import { EditorView, keymap } from '@codemirror/view'
  import { basicSetup } from 'codemirror'
  import { Debounced, onClickOutside } from 'runed'
  import { untrack } from 'svelte'
  import { toast } from 'svelte-sonner'
  import { fade, scale, slide } from 'svelte/transition'
  import { apiUpdateDoc, apiUploadFile, apiUploadImage } from '$lib/api/docs'
  import LucideBold from '$lib/components/icons/lucide/LucideBold.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideCode from '$lib/components/icons/lucide/LucideCode.svelte'
  import LucideColumns2 from '$lib/components/icons/lucide/LucideColumns2.svelte'
  import LucideDatabase from '$lib/components/icons/lucide/LucideDatabase.svelte'
  import LucideEye from '$lib/components/icons/lucide/LucideEye.svelte'
  import LucideGitBranch from '$lib/components/icons/lucide/LucideGitBranch.svelte'
  import LucideHeading2 from '$lib/components/icons/lucide/LucideHeading2.svelte'
  import LucideImage from '$lib/components/icons/lucide/LucideImage.svelte'
  import LucidePaperclip from '$lib/components/icons/lucide/LucidePaperclip.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import LucideUploadCloud from '$lib/components/icons/lucide/LucideUploadCloud.svelte'
  import LucideItalic from '$lib/components/icons/lucide/LucideItalic.svelte'
  import LucideLayers from '$lib/components/icons/lucide/LucideLayers.svelte'
  import LucideLightbulb from '$lib/components/icons/lucide/LucideLightbulb.svelte'
  import LucideLink from '$lib/components/icons/lucide/LucideLink.svelte'
  import LucideList from '$lib/components/icons/lucide/LucideList.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideMaximize2 from '$lib/components/icons/lucide/LucideMaximize2.svelte'
  import LucidePenTool from '$lib/components/icons/lucide/LucidePenTool.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideQuote from '$lib/components/icons/lucide/LucideQuote.svelte'
  import LucideRotateCcw from '$lib/components/icons/lucide/LucideRotateCcw.svelte'
  import LucideSave from '$lib/components/icons/lucide/LucideSave.svelte'
  import LucideSigma from '$lib/components/icons/lucide/LucideSigma.svelte'
  import LucideSparkles from '$lib/components/icons/lucide/LucideSparkles.svelte'
  import LucideSquareCheck from '$lib/components/icons/lucide/LucideSquareCheck.svelte'
  import LucideSquareCode from '$lib/components/icons/lucide/LucideSquareCode.svelte'
  import LucideTable from '$lib/components/icons/lucide/LucideTable.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import DocLivePreview from '$lib/components/pages/docs/DocLivePreview.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocDocument } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { clearDraft, loadDraft, saveDraft } from '$lib/utils/draft-storage'
  import { renderExcalidrawDiagrams } from '$lib/utils/excalidraw-render'
  import { renderMarkdown } from '$lib/utils/markdown'
  import { renderMermaidDiagrams } from '$lib/utils/mermaid-render'
  import { validateUpdateDoc } from '$lib/validations/docs'

  type EditorViewMode = 'editor' | 'split' | 'live' | 'preview'

  function parseInitialMode(): EditorViewMode {
    const param = page.url.searchParams.get('mode')
    if (param === 'editor' || param === 'split' || param === 'live' || param === 'preview') {
      return param
    }
    return 'split'
  }

  let {
    doc,
    onClose,
    onSaved
  }: {
    doc: DocDocument
    onClose: () => void
    onSaved?: (updated: DocDocument) => void
  } = $props()

  let mode = $state<EditorViewMode>(parseInitialMode())
  let draft = $state(untrack(() => doc.raw))
  let savedSnapshot = $state(untrack(() => doc.raw))
  let draftHydrated = $state(false)
  let pending = $state(false)

  // Mobile (< sm): always open straight into Live Edit mode
  $effect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const syncMobile = () => {
      if (mq.matches && mode !== 'live') {
        mode = 'live'
      }
    }
    syncMobile()
    mq.addEventListener('change', syncMobile)
    return () => {
      mq.removeEventListener('change', syncMobile)
    }
  })
  let validationError = $state('')
  let previewArticleEl = $state<HTMLElement | null>(null)
  let editorHost = $state<HTMLElement | null>(null)
  let imageInputEl = $state<HTMLInputElement | null>(null)
  let uploadingImage = $state(false)
  let fileInputEl = $state<HTMLInputElement | null>(null)
  let uploadingFile = $state(false)
  let fileDragDepth = 0
  let isFileDragging = $state(false)
  let showFrontmatterForm = $state(false)
  let mobileToolsOpen = $state(false)
  let newTagInput = $state('')

  function appendLiveSnippet(snippet: string, label: string) {
    const trimmed = draft.replace(/\s+$/, '')
    draft = trimmed ? `${trimmed}\n\n${snippet.trim()}\n` : `${snippet.trim()}\n`
    mobileToolsOpen = false
    toast.success(`${label} ditambahkan di akhir dokumen`)
  }
  let cmView = $state<EditorView | null>(null)
  let splitContainerEl = $state<HTMLDivElement | null>(null)
  let splitRatio = $state(50)
  let isResizingSplit = $state(false)
  let contextMenuEl = $state<HTMLElement>()
  let contextMenu = $state<{ open: boolean; x: number; y: number }>({
    open: false,
    x: 0,
    y: 0
  })

  // Slash Command (`/`) menu state (Notion / Nuxt UI Editor style)
  interface SlashCommand {
    id: string
    label: string
    hint: string
    snippet: string
  }

  const SLASH_COMMANDS: SlashCommand[] = [
    { id: 'h2', label: 'Heading 2', hint: '## Judul', snippet: '## Judul Bagian' },
    { id: 'h3', label: 'Heading 3', hint: '### Subjudul', snippet: '### Subjudul' },
    { id: 'list', label: 'Bullet List', hint: '- Item', snippet: '- Item daftar' },
    { id: 'task', label: 'Task List', hint: '- [ ] Tugas', snippet: '- [ ] Tugas baru' },
    {
      id: 'table',
      label: 'Tabel Markdown',
      hint: '| Kolom |',
      snippet: '| Kolom 1 | Kolom 2 |\n| --- | --- |\n| Nilai 1 | Nilai 2 |'
    },
    {
      id: 'alert-tip',
      label: 'Alert Tip',
      hint: '::alert{type="tip"}',
      snippet: '::alert{type="tip"}\nTulis tips di sini.\n::'
    },
    {
      id: 'alert-warn',
      label: 'Alert Warning',
      hint: '::alert{type="warning"}',
      snippet: '::alert{type="warning"}\nPerhatian penting di sini.\n::'
    },
    {
      id: 'code',
      label: 'Code Block',
      hint: '```ts',
      snippet: '```ts\nconsole.log("hello")\n```'
    },
    {
      id: 'code-group',
      label: 'Code Group Tabs',
      hint: '::code-group',
      snippet:
        '::code-group\n```ts [TypeScript]\nconsole.log("hello")\n```\n\n```js [JavaScript]\nconsole.log("hello")\n```\n::'
    },
    {
      id: 'mermaid',
      label: 'Diagram Mermaid.js',
      hint: '```mermaid',
      snippet: '```mermaid\nflowchart LR\n  A["Mulai"] --> B["Selesai"]\n```'
    },
    {
      id: 'dbml',
      label: 'Database DBML',
      hint: '```dbml',
      snippet: '```dbml\nTable users {\n  id int [pk]\n  name varchar\n}\n```'
    },
    {
      id: 'excalidraw',
      label: 'Whiteboard Excalidraw',
      hint: '```excalidraw',
      snippet:
        '```excalidraw\n{\n  "type": "excalidraw",\n  "version": 2,\n  "elements": [],\n  "appState": {\n    "viewBackgroundColor": "#ffffff"\n  }\n}\n```'
    },
    {
      id: 'wikilink',
      label: 'Wiki-link',
      hint: '[[slug]]',
      snippet: '[[docvelt/index|Beranda]]'
    },
    {
      id: 'latex-block',
      label: 'Formula LaTeX (Block)',
      hint: '$$...$$',
      snippet: '$$\nE = mc^2\n$$'
    },
    {
      id: 'latex-inline',
      label: 'Formula LaTeX (Inline)',
      hint: '$...$',
      snippet: '$E = mc^2$'
    }
  ]

  let slashMenu = $state<{
    open: boolean
    x: number
    y: number
    from: number
    to: number
    query: string
    activeIndex: number
  }>({
    open: false,
    x: 0,
    y: 0,
    from: 0,
    to: 0,
    query: '',
    activeIndex: 0
  })

  const filteredSlashCommands = $derived.by(() => {
    const q = slashMenu.query.trim().toLowerCase()
    if (!q) return SLASH_COMMANDS
    return SLASH_COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    )
  })

  function closeSlashMenu() {
    if (slashMenu.open) slashMenu = { ...slashMenu, open: false, query: '', activeIndex: 0 }
  }

  function applySlashCommand(cmd: SlashCommand) {
    if (!cmView) return
    if (cmd.id === 'table') {
      cmView.dispatch({ changes: { from: slashMenu.from, to: slashMenu.to, insert: '' } })
      closeSlashMenu()
      openTableBuilder()
      return
    }
    cmView.dispatch({
      changes: { from: slashMenu.from, to: slashMenu.to, insert: cmd.snippet },
      selection: { anchor: slashMenu.from + cmd.snippet.length }
    })
    closeSlashMenu()
    cmView.focus()
  }

  type ToolbarDropdown = 'heading' | 'format' | 'list' | 'insert' | null
  let openDropdown = $state<ToolbarDropdown>(null)
  let toolbarGroupEl = $state<HTMLElement>()

  onClickOutside(
    () => toolbarGroupEl,
    () => {
      if (openDropdown) openDropdown = null
    }
  )

  function toggleDropdown(name: Exclude<ToolbarDropdown, null>) {
    openDropdown = openDropdown === name ? null : name
  }

  function closeDropdown() {
    openDropdown = null
  }

  function insertRawAtCursor(text: string) {
    closeContextMenu()
    closeDropdown()
    if (!cmView) {
      draft = `${draft}${text}`
      return
    }
    const { from, to } = cmView.state.selection.main
    cmView.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + text.length }
    })
    cmView.focus()
  }

  function openTableBuilder() {
    closeContextMenu()
    closeDropdown()
    uiStore.openTableModal({
      onInsert: (md) => insertRawAtCursor(md)
    })
  }

  const themeCompartment = new Compartment()

  const modeIndex = $derived(mode === 'editor' ? 0 : mode === 'split' ? 1 : mode === 'live' ? 2 : 3)
  const modeMeta = $derived(
    mode === 'editor'
      ? {
          label: 'Raw Markdown',
          stripe: 'from-accent/40 via-accent-strong to-accent/40',
          badge: 'bg-accent-soft text-accent-strong border-accent-strong/25',
          dot: 'bg-accent-strong'
        }
      : mode === 'split'
        ? {
            label: 'Split View',
            stripe: 'from-accent-strong via-sky-500 to-accent-strong',
            badge: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25',
            dot: 'bg-sky-500'
          }
        : mode === 'live'
          ? {
              label: 'Live 1:1 Blocks',
              stripe: 'from-violet-500 via-accent-strong to-violet-500',
              badge: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25',
              dot: 'bg-violet-500'
            }
          : {
              label: 'Preview Only',
              stripe: 'from-emerald-500/50 via-emerald-500 to-emerald-500/50',
              badge:
                'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
              dot: 'bg-emerald-500'
            }
  )
  const isDirty = $derived(draft !== savedSnapshot)
  const debouncedDraft = new Debounced(() => draft, 120)
  const preview = $derived(
    renderMarkdown(debouncedDraft.current, { currentFilePath: doc.filePath })
  )

  onClickOutside(
    () => contextMenuEl,
    () => {
      if (contextMenu.open) contextMenu = { ...contextMenu, open: false }
    }
  )

  function startSplitResize(event: MouseEvent) {
    if (event.button !== 0 || mode !== 'split') return
    event.preventDefault()
    isResizingSplit = true

    const onMove = (e: MouseEvent) => {
      if (!splitContainerEl) return
      const rect = splitContainerEl.getBoundingClientRect()
      if (rect.width <= 0) return
      const pct = ((e.clientX - rect.left) / rect.width) * 100
      splitRatio = Math.max(20, Math.min(80, pct))
    }

    const onUp = () => {
      isResizingSplit = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function handleSplitDividerKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      splitRatio = Math.max(20, splitRatio - 5)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      splitRatio = Math.min(80, splitRatio + 5)
    } else if (event.key === 'Home') {
      event.preventDefault()
      splitRatio = 50
    }
  }

  function closeContextMenu() {
    if (contextMenu.open) contextMenu = { ...contextMenu, open: false }
  }

  function createLightTheme() {
    return EditorView.theme({
      '&': {
        backgroundColor: '#ffffff',
        color: '#18181b'
      },
      '.cm-gutters': {
        backgroundColor: '#f8fafc',
        color: '#94a3b8',
        borderRight: '1px solid #e4e4e7'
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(255, 62, 0, 0.06)'
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'rgba(255, 62, 0, 0.12)'
      }
    })
  }

  function createDarkTheme() {
    return [
      oneDark,
      EditorView.theme(
        {
          '&': {
            backgroundColor: '#0c0c0d',
            color: '#d4d4d8'
          },
          '.cm-scroller': {
            backgroundColor: '#0c0c0d'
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

  async function uploadAndInsertFile(file: File) {
    if (uploadingFile) return
    uploadingFile = true
    const loadingId = toast.loading(`Mengunggah ${file.name}...`)
    try {
      const res = await apiUploadFile(file)
      toast.dismiss(loadingId)
      if (!res.success || !res.data?.url) {
        toast.error(res.message || 'Gagal mengunggah file')
        return
      }
      const { url, name, size, date } = res.data
      const snippet = `\n::file{url="${url}" name="${name}" size="${size}" date="${date}"}\n`
      if (cmView) {
        const { from, to } = cmView.state.selection.main
        cmView.dispatch({
          changes: { from, to, insert: snippet },
          selection: { anchor: from + snippet.length }
        })
        cmView.focus()
      } else {
        draft = `${draft}\n${snippet}`
      }
      toast.success(`File ${name} berhasil diunggah`)
    } catch {
      toast.dismiss(loadingId)
      toast.error('Gagal mengunggah file')
    } finally {
      uploadingFile = false
    }
  }

  function handleFileInputChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (file) void uploadAndInsertFile(file)
    input.value = ''
  }

  function hasFilesInTransfer(event: DragEvent): boolean {
    const types = event.dataTransfer?.types
    if (!types) return false
    return Array.from(types).includes('Files')
  }

  function handleFileDragEnter(event: DragEvent) {
    if (!hasFilesInTransfer(event)) return
    event.preventDefault()
    fileDragDepth += 1
    isFileDragging = true
  }

  function handleFileDragOver(event: DragEvent) {
    if (!hasFilesInTransfer(event)) return
    event.preventDefault()
  }

  function handleFileDragLeave(event: DragEvent) {
    if (!hasFilesInTransfer(event)) return
    fileDragDepth = Math.max(0, fileDragDepth - 1)
    if (fileDragDepth === 0) isFileDragging = false
  }

  async function handleFileDrop(event: DragEvent) {
    if (!hasFilesInTransfer(event)) return
    event.preventDefault()
    fileDragDepth = 0
    isFileDragging = false
    const files = Array.from(event.dataTransfer?.files ?? [])
    for (const file of files) {
      if (['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
        await uploadAndInsertImage(file)
      } else {
        await uploadAndInsertFile(file)
      }
    }
  }

  const frontmatterFields = $derived.by(() => {
    const normalized = draft.replace(/\r\n/g, '\n')
    const result = { title: '', description: '', order: 1, tags: [] as string[] }
    if (!normalized.startsWith('---\n')) return result
    const endIdx = normalized.indexOf('\n---\n', 4)
    if (endIdx === -1) return result
    const block = normalized.slice(4, endIdx)

    const titleMatch = block.match(/^title:\s*(.*)$/m)
    if (titleMatch) result.title = titleMatch[1].trim().replace(/^['"]|['"]$/g, '')
    const descMatch = block.match(/^description:\s*(.*)$/m)
    if (descMatch) result.description = descMatch[1].trim().replace(/^['"]|['"]$/g, '')
    const orderMatch = block.match(/^order:\s*(\d+)/m)
    if (orderMatch) result.order = Number(orderMatch[1]) || 1

    const inlineTagsMatch = block.match(/^tags:\s*\[([^\]]*)\]/m)
    if (inlineTagsMatch) {
      result.tags = inlineTagsMatch[1]
        .split(',')
        .map((t) =>
          t
            .trim()
            .replace(/^['"]|['"]$/g, '')
            .toLowerCase()
        )
        .filter(Boolean)
    } else {
      const listMatch = block.match(/^tags:\s*\n((?:\s*-\s*.+\n?)+)/m)
      if (listMatch) {
        result.tags = listMatch[1]
          .split('\n')
          .map((l) =>
            l
              .replace(/^\s*-\s*/, '')
              .trim()
              .replace(/^['"]|['"]$/g, '')
              .toLowerCase()
          )
          .filter(Boolean)
      }
    }
    return result
  })

  function patchFrontmatter(
    patch: Partial<{ title: string; description: string; order: number; tags: string[] }>
  ) {
    const next = {
      title: patch.title ?? frontmatterFields.title,
      description: patch.description ?? frontmatterFields.description,
      order: patch.order ?? frontmatterFields.order,
      tags: patch.tags ?? frontmatterFields.tags
    }
    const yamlString = (v: string) =>
      /[:#[\]{},&*?|>!%@`]/.test(v) || v.startsWith(' ') ? JSON.stringify(v) : v
    const lines = [
      '---',
      `title: ${yamlString(next.title)}`,
      `description: ${yamlString(next.description)}`,
      `order: ${Number.isFinite(next.order) ? Math.max(0, Math.round(next.order)) : 1}`
    ]
    if (next.tags.length > 0) {
      lines.push(`tags: [${next.tags.map((t) => t.trim().toLowerCase()).join(', ')}]`)
    }
    lines.push('---')
    const newHeader = lines.join('\n')

    const normalized = draft.replace(/\r\n/g, '\n')
    let nextDraft: string
    if (normalized.startsWith('---\n')) {
      const endIdx = normalized.indexOf('\n---\n', 4)
      if (endIdx !== -1) {
        nextDraft = `${newHeader}\n${normalized.slice(endIdx + 5)}`
      } else {
        nextDraft = `${newHeader}\n\n${normalized}`
      }
    } else {
      nextDraft = `${newHeader}\n\n${normalized}`
    }

    draft = nextDraft
    if (cmView) {
      cmView.dispatch({
        changes: { from: 0, to: cmView.state.doc.length, insert: nextDraft }
      })
    }
  }

  function addFrontmatterTag() {
    const cleaned = newTagInput.trim().toLowerCase().replace(/,/g, '')
    if (!cleaned) return
    if (!frontmatterFields.tags.includes(cleaned)) {
      patchFrontmatter({ tags: [...frontmatterFields.tags, cleaned] })
    }
    newTagInput = ''
  }

  function removeFrontmatterTag(tagToRemove: string) {
    patchFrontmatter({ tags: frontmatterFields.tags.filter((t) => t !== tagToRemove) })
  }

  async function uploadAndInsertImage(file: File) {
    if (uploadingImage) return
    uploadingImage = true
    const loadingId = toast.loading('Mengunggah gambar...')
    try {
      const res = await apiUploadImage(file)
      toast.dismiss(loadingId)
      if (!res.success || !res.data?.url) {
        toast.error(res.message || 'Gagal mengunggah gambar')
        return
      }
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'gambar'
      const snippet = `![${alt}](${res.data.url})`
      if (cmView) {
        const { from, to } = cmView.state.selection.main
        cmView.dispatch({
          changes: { from, to, insert: snippet },
          selection: { anchor: from + snippet.length }
        })
        cmView.focus()
      } else {
        draft = `${draft}\n${snippet}\n`
      }
      toast.success('Gambar berhasil disisipkan')
    } catch {
      toast.dismiss(loadingId)
      toast.error('Terjadi kesalahan saat mengunggah gambar')
    } finally {
      uploadingImage = false
    }
  }

  function handleImageInputChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (file) {
      void uploadAndInsertImage(file)
    }
    input.value = ''
  }

  async function saveDocument() {
    if (pending) return
    const check = validateUpdateDoc({ content: draft })
    if (!check.valid) {
      validationError = check.errors.content ?? 'Konten tidak valid'
      toast.error(validationError)
      return
    }

    validationError = ''
    pending = true
    try {
      const res = await apiUpdateDoc(doc.slug, draft)
      if (!res.success) {
        toast.error(res.message)
        return
      }

      const updated = res.data as DocDocument
      savedSnapshot = updated.raw
      await clearDraft(doc.slug)
      toast.success('Perubahan berhasil disimpan')
      onSaved?.(updated)
      await invalidateAll()
      onClose()
    } catch {
      toast.error('Gagal menyimpan perubahan ke disk')
    } finally {
      pending = false
    }
  }

  function setMode(nextMode: EditorViewMode) {
    mode = nextMode
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.set('mode', nextMode)
      window.history.replaceState(null, '', url.pathname + url.search)
    }
  }

  async function resetDraftToSaved() {
    draft = savedSnapshot
    await clearDraft(doc.slug)
    if (cmView) {
      const current = cmView.state.doc.toString()
      if (current !== savedSnapshot) {
        cmView.dispatch({
          changes: { from: 0, to: current.length, insert: savedSnapshot }
        })
      }
    }
    toast.info('Draf dikembalikan ke versi file tersimpan')
  }

  // Persist unsaved drafts to IndexedDB so refresh never loses your edits
  const debouncedPersist = new Debounced(() => draft, 250)
  $effect(() => {
    if (!draftHydrated) return
    const current = debouncedPersist.current
    const slug = doc.slug
    if (current === savedSnapshot) {
      void clearDraft(slug)
    } else {
      void saveDraft(slug, current)
    }
  })

  // Mount CodeMirror once per editorHost + doc.slug.
  // Read initial doc.raw & theme with untrack() so typing or toggling theme
  // NEVER destroys/recreates EditorView (preserves focus, cursor & Ctrl+Z history).
  $effect(() => {
    const host = editorHost
    const slug = doc.slug
    if (!host) return

    const initialDoc = untrack(() => doc.raw)
    const initialMode = untrack(() => themeStore.mode)

    draft = initialDoc
    savedSnapshot = initialDoc
    draftHydrated = false
    validationError = ''

    let cancelled = false
    void loadDraft(slug).then((stored) => {
      if (cancelled) return
      if (stored !== null && stored !== initialDoc) {
        draft = stored
        if (cmView) {
          const cur = cmView.state.doc.toString()
          if (cur !== stored) {
            cmView.dispatch({
              changes: { from: 0, to: cur.length, insert: stored }
            })
          }
        }
        toast.info('Draf yang belum disimpan dipulihkan')
      }
      draftHydrated = true
    })

    const view = new EditorView({
      state: EditorState.create({
        doc: initialDoc,
        extensions: [
          basicSetup,
          EditorView.lineWrapping,
          markdown({ base: markdownLanguage, codeLanguages: languages }),
          themeCompartment.of(initialMode === 'dark' ? createDarkTheme() : createLightTheme()),
          keymap.of([
            {
              key: 'Mod-s',
              run: () => {
                void saveDocument()
                return true
              }
            },
            {
              key: 'ArrowDown',
              run: () => {
                if (!slashMenu.open || filteredSlashCommands.length === 0) return false
                slashMenu = {
                  ...slashMenu,
                  activeIndex: (slashMenu.activeIndex + 1) % filteredSlashCommands.length
                }
                return true
              }
            },
            {
              key: 'ArrowUp',
              run: () => {
                if (!slashMenu.open || filteredSlashCommands.length === 0) return false
                slashMenu = {
                  ...slashMenu,
                  activeIndex:
                    (slashMenu.activeIndex - 1 + filteredSlashCommands.length) %
                    filteredSlashCommands.length
                }
                return true
              }
            },
            {
              key: 'Enter',
              run: () => {
                if (!slashMenu.open) return false
                const picked = filteredSlashCommands[slashMenu.activeIndex]
                if (picked) {
                  applySlashCommand(picked)
                  return true
                }
                return false
              }
            },
            {
              key: 'Escape',
              run: () => {
                if (!slashMenu.open) return false
                closeSlashMenu()
                return true
              }
            }
          ]),
          EditorView.domEventHandlers({
            contextmenu: (event, editorView) => {
              const { from, to } = editorView.state.selection.main
              if (from === to) {
                closeContextMenu()
                return false
              }
              event.preventDefault()
              const menuWidth = 210
              const menuHeight = 320
              const x = Math.min(event.clientX, Math.max(8, window.innerWidth - menuWidth - 8))
              const y = Math.min(event.clientY, Math.max(8, window.innerHeight - menuHeight - 8))
              contextMenu = { open: true, x, y }
              return true
            },
            mousedown: () => {
              closeContextMenu()
              return false
            },
            paste: (event) => {
              const items = event.clipboardData?.items
              if (!items) return false
              for (const item of items) {
                if (item.type.startsWith('image/')) {
                  const file = item.getAsFile()
                  if (file) {
                    event.preventDefault()
                    void uploadAndInsertImage(file)
                    return true
                  }
                }
              }
              return false
            }
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              draft = update.state.doc.toString()
              if (validationError) validationError = ''
            }
            if (update.docChanged || update.selectionSet) {
              const sel = update.state.selection.main
              if (!sel.empty) {
                closeSlashMenu()
                return
              }
              const line = update.state.doc.lineAt(sel.head)
              const before = line.text.slice(0, sel.head - line.from)
              const match = before.match(/(?:^|\s)\/([a-z0-9-]*)$/i)
              if (match) {
                const slashOffset = before.lastIndexOf('/')
                const from = line.from + slashOffset
                const coords = update.view.coordsAtPos(sel.head)
                if (coords) {
                  const x = Math.min(coords.left, Math.max(8, window.innerWidth - 260))
                  const y = Math.min(coords.bottom + 6, Math.max(8, window.innerHeight - 300))
                  slashMenu = {
                    open: true,
                    x,
                    y,
                    from,
                    to: sel.head,
                    query: match[1] ?? '',
                    activeIndex: 0
                  }
                }
              } else if (slashMenu.open) {
                closeSlashMenu()
              }
            }
          })
        ]
      }),
      parent: host
    })

    cmView = view

    return () => {
      cancelled = true
      closeContextMenu()
      view.destroy()
      cmView = null
    }
  })

  // Reconfigure CodeMirror theme reactively without destroying editor state
  $effect(() => {
    const activeMode = themeStore.mode
    if (!cmView) return
    const nextTheme = activeMode === 'dark' ? createDarkTheme() : createLightTheme()
    cmView.dispatch({
      effects: themeCompartment.reconfigure(nextTheme)
    })
  })

  // Render Mermaid diagrams in editor preview panel reactively
  $effect(() => {
    const container = previewArticleEl
    const _html = preview.html
    const isDark = themeStore.mode === 'dark'
    if (!container || mode === 'live' || mode === 'editor') return
    void renderMermaidDiagrams(container, isDark)
    void renderExcalidrawDiagrams(container, isDark)
  })

  // Sync external edits (e.g. from 1:1 Live Preview mode) back into CodeMirror without destroying state
  function syncDraftFromLive(nextDraft: string) {
    draft = nextDraft
    if (validationError) validationError = ''
    if (!cmView) return
    const current = cmView.state.doc.toString()
    if (current !== nextDraft) {
      cmView.dispatch({
        changes: { from: 0, to: current.length, insert: nextDraft }
      })
    }
  }

  function wrapSelection(prefix: string, suffix = '', placeholder = 'teks') {
    closeContextMenu()
    if (!cmView) return
    const { from, to } = cmView.state.selection.main
    const selected = cmView.state.sliceDoc(from, to) || placeholder
    const insert = `${prefix}${selected}${suffix}`
    cmView.dispatch({
      changes: { from, to, insert },
      selection: { anchor: from + prefix.length, head: from + prefix.length + selected.length }
    })
    cmView.focus()
  }

  function insertLinePrefix(prefix: string, placeholder = 'Teks') {
    closeContextMenu()
    if (!cmView) return
    const { from } = cmView.state.selection.main
    const line = cmView.state.doc.lineAt(from)
    const text = line.text.trim() ? line.text : placeholder
    const insert = line.text.startsWith(prefix) ? line.text : `${prefix}${text}`
    cmView.dispatch({
      changes: { from: line.from, to: line.to, insert },
      selection: { anchor: line.from + insert.length }
    })
    cmView.focus()
  }

  function handleClose() {
    if (isDirty) {
      toast.warning('Perubahan belum disimpan. Tekan Simpan sebelum menutup jika ingin menyimpan.')
    }
    onClose()
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && contextMenu.open) {
      closeContextMenu()
      return
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      void saveDocument()
    }
  }}
  onresize={closeContextMenu}
/>

<div
  role="region"
  aria-label="Editor dokumentasi"
  ondragenter={handleFileDragEnter}
  ondragover={handleFileDragOver}
  ondragleave={handleFileDragLeave}
  ondrop={(e) => void handleFileDrop(e)}
  class="editor-draft-grid relative flex h-[calc(100vh-4rem)] flex-col bg-bg transition-colors duration-200 motion-reduce:transition-none"
>
  {#if isFileDragging}
    <div
      class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-6 backdrop-blur-xs"
    >
      <div
        class="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-accent-strong bg-bg-elevated/95 px-12 py-10 text-center shadow-2xl"
      >
        <div
          class="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent-strong"
        >
          <LucideUploadCloud class="size-7" />
        </div>
        <div>
          <p class="text-base font-semibold text-fg">Lepas file untuk mengunggah</p>
          <p class="mt-1 text-xs text-fg-muted">
            Gambar (PNG/JPG/WEBP/GIF) otomatis disisipkan sebagai gambar • File lain sebagai kartu
            unduhan
          </p>
        </div>
      </div>
    </div>
  {/if}
  <!-- Subtle studio drafting accent stripe (color changes per active mode) -->
  <div
    aria-hidden="true"
    class={cn(
      'pointer-events-none h-[2px] w-full shrink-0 bg-gradient-to-r transition-all duration-300 motion-reduce:transition-none',
      isDirty ? 'from-amber-400 via-accent-strong to-amber-400' : modeMeta.stripe
    )}
  ></div>

  <!-- Top Editor Action Bar (desktop only; mobile uses bottom bar to avoid double header) -->
  <div
    class="hidden flex-wrap items-center justify-between gap-3 border-b border-border bg-bg-elevated/95 px-4 py-2.5 backdrop-blur-xs sm:flex"
  >
    <div class="flex min-w-0 items-center gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <span
            aria-hidden="true"
            class={cn(
              'size-2 shrink-0 rounded-full transition-colors motion-reduce:transition-none',
              isDirty
                ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.75)] motion-safe:animate-pulse'
                : modeMeta.dot
            )}
          ></span>
          <span class="truncate text-sm font-semibold text-fg">{doc.meta.title}</span>
          {#if isDirty}
            <span
              class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
            >
              Belum disimpan
            </span>
          {:else}
            <span
              class="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-strong"
            >
              Tersimpan
            </span>
          {/if}
        </div>
        <div class="mt-0.5 flex items-center gap-2">
          <p class="truncate font-mono text-[11px] text-fg-subtle">content/{doc.filePath}</p>
          <span
            class={cn(
              'hidden rounded-full border px-1.5 py-0 text-[10px] font-medium transition-colors motion-reduce:transition-none sm:inline-flex',
              modeMeta.badge
            )}
          >
            {modeMeta.label}
          </span>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <!-- Sliding Mode Toggle (desktop only; mobile is always Live Edit) -->
      <div
        class="relative hidden grid-cols-4 rounded-lg border border-border bg-bg-muted p-0.5 sm:grid"
        role="group"
        aria-label="Mode tampilan editor"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/4)] rounded-md bg-bg shadow-xs transition-transform duration-200 ease-out motion-reduce:transition-none"
          style={`transform: translateX(${modeIndex * 100}%)`}
        ></div>

        <button
          type="button"
          onclick={() => setMode('editor')}
          class={cn(
            'relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-200 motion-reduce:transition-none',
            mode === 'editor' ? 'text-fg' : 'text-fg-muted hover:text-fg'
          )}
        >
          <LucideMaximize2 class="size-3.5" />
          <span class="hidden sm:inline">Editor</span>
        </button>
        <button
          type="button"
          onclick={() => setMode('split')}
          class={cn(
            'relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-200 motion-reduce:transition-none',
            mode === 'split' ? 'text-fg' : 'text-fg-muted hover:text-fg'
          )}
        >
          <LucideColumns2 class="size-3.5" />
          <span class="hidden sm:inline">Split</span>
        </button>
        <button
          type="button"
          onclick={() => setMode('live')}
          title="Mode Live 1:1 di preview asli (klik blok untuk edit langsung)"
          class={cn(
            'relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-200 motion-reduce:transition-none',
            mode === 'live' ? 'text-fg' : 'text-fg-muted hover:text-fg'
          )}
        >
          <LucideSparkles class="size-3.5" />
          <span class="hidden sm:inline">Live</span>
        </button>
        <button
          type="button"
          onclick={() => setMode('preview')}
          class={cn(
            'relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-200 motion-reduce:transition-none',
            mode === 'preview' ? 'text-fg' : 'text-fg-muted hover:text-fg'
          )}
        >
          <LucideEye class="size-3.5" />
          <span class="hidden sm:inline">Preview</span>
        </button>
      </div>

      <UIButton variant="outline" size="sm" onclick={handleClose}>
        <LucideX class="size-3.5" />
        <span class="hidden sm:inline">Tutup</span>
      </UIButton>

      <UIButton
        variant="outline"
        size="sm"
        disabled={pending || !isDirty}
        title="Kembalikan draf ke versi file tersimpan"
        onclick={() => void resetDraftToSaved()}
      >
        <span>Reset</span>
      </UIButton>

      <UIButton
        variant="primary"
        size="sm"
        disabled={pending || !isDirty}
        onclick={() => void saveDocument()}
      >
        {#if pending}
          <LucideLoaderCircle class="size-3.5 motion-safe:animate-spin" />
          <span>Menyimpan...</span>
        {:else}
          <LucideSave class="size-3.5" />
          <span>Simpan</span>
        {/if}
      </UIButton>
    </div>
  </div>

  <!-- Collapsible Markdown Toolbar -->
  <div
    class={cn(
      'relative z-20 grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
      mode === 'preview' || mode === 'live'
        ? 'grid-rows-[0fr] opacity-0'
        : 'grid-rows-[1fr] opacity-100'
    )}
  >
    <div class={cn(mode === 'preview' || mode === 'live' ? 'overflow-hidden' : 'overflow-visible')}>
      <div
        bind:this={toolbarGroupEl}
        class="flex flex-wrap items-center gap-1.5 border-b border-border bg-bg-muted/40 px-4 py-1.5"
        aria-label="Toolbar format Markdown"
      >
        <!-- Dropdown 1: Heading (H1-H6) -->
        <div class="relative">
          <button
            type="button"
            onclick={() => toggleDropdown('heading')}
            class={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
              openDropdown === 'heading'
                ? 'border-accent-strong bg-accent-soft text-accent-strong'
                : 'border-border bg-bg text-fg hover:bg-bg-muted'
            )}
          >
            <LucideHeading2 class="size-3.5" />
            <span>Heading</span>
            <LucideChevronDown class="size-3 opacity-70" />
          </button>

          {#if openDropdown === 'heading'}
            <div
              transition:scale={{ duration: 110, start: 0.96 }}
              role="menu"
              class="absolute top-full left-0 z-40 mt-1.5 w-44 rounded-xl border border-border-strong bg-bg-elevated p-1 shadow-xl"
            >
              {#each [1, 2, 3, 4, 5, 6] as lvl (lvl)}
                <button
                  type="button"
                  role="menuitem"
                  onclick={() => {
                    closeDropdown()
                    insertLinePrefix(`${'#'.repeat(lvl)} `, `Heading ${lvl}`)
                  }}
                  class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
                >
                  <span class="font-medium">Heading {lvl}</span>
                  <span class="font-mono text-[10px] text-fg-subtle">{'#'.repeat(lvl)}</span>
                </button>
              {/each}
            </div>
          {/if}
        </div>

        <!-- Dropdown 2: Format Teks -->
        <div class="relative">
          <button
            type="button"
            onclick={() => toggleDropdown('format')}
            class={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
              openDropdown === 'format'
                ? 'border-accent-strong bg-accent-soft text-accent-strong'
                : 'border-border bg-bg text-fg hover:bg-bg-muted'
            )}
          >
            <LucideBold class="size-3.5" />
            <span>Format</span>
            <LucideChevronDown class="size-3 opacity-70" />
          </button>

          {#if openDropdown === 'format'}
            <div
              transition:scale={{ duration: 110, start: 0.96 }}
              role="menu"
              class="absolute top-full left-0 z-40 mt-1.5 w-48 rounded-xl border border-border-strong bg-bg-elevated p-1 shadow-xl"
            >
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('**', '**', 'tebal')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideBold class="size-3.5 text-fg-subtle" />
                <span>Tebal</span>
                <span class="ml-auto font-mono text-[10px] text-fg-subtle">**x**</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('*', '*', 'miring')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideItalic class="size-3.5 text-fg-subtle" />
                <span>Miring</span>
                <span class="ml-auto font-mono text-[10px] text-fg-subtle">*x*</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('`', '`', 'kode')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideCode class="size-3.5 text-fg-subtle" />
                <span>Kode Inline</span>
                <span class="ml-auto font-mono text-[10px] text-fg-subtle">`x`</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('\n```ts\n', '\n```\n', 'const hello = "world"')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideSquareCode class="size-3.5 text-fg-subtle" />
                <span>Blok Kode</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  insertLinePrefix('> ', 'Kutipan')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideQuote class="size-3.5 text-fg-subtle" />
                <span>Kutipan</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('[', '](https://example.com)', 'teks tautan')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideLink class="size-3.5 text-fg-subtle" />
                <span>Tautan</span>
              </button>
            </div>
          {/if}
        </div>

        <!-- Dropdown 3: List -->
        <div class="relative">
          <button
            type="button"
            onclick={() => toggleDropdown('list')}
            class={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
              openDropdown === 'list'
                ? 'border-accent-strong bg-accent-soft text-accent-strong'
                : 'border-border bg-bg text-fg hover:bg-bg-muted'
            )}
          >
            <LucideList class="size-3.5" />
            <span>List</span>
            <LucideChevronDown class="size-3 opacity-70" />
          </button>

          {#if openDropdown === 'list'}
            <div
              transition:scale={{ duration: 110, start: 0.96 }}
              role="menu"
              class="absolute top-full left-0 z-40 mt-1.5 w-44 rounded-xl border border-border-strong bg-bg-elevated p-1 shadow-xl"
            >
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  insertLinePrefix('- ', 'Item daftar')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideList class="size-3.5 text-fg-subtle" />
                <span>Bullet List</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  insertLinePrefix('- [ ] ', 'Tugas baru')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideSquareCheck class="size-3.5 text-fg-subtle" />
                <span>Task List</span>
              </button>
            </div>
          {/if}
        </div>

        <!-- Dropdown 4: Sisipkan (Komponen, Diagram, LaTeX, Tabel) -->
        <div class="relative">
          <button
            type="button"
            onclick={() => toggleDropdown('insert')}
            class={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
              openDropdown === 'insert'
                ? 'border-accent-strong bg-accent-soft text-accent-strong'
                : 'border-border bg-bg text-fg hover:bg-bg-muted'
            )}
          >
            <LucideSparkles class="size-3.5 text-accent-strong" />
            <span>Sisipkan</span>
            <LucideChevronDown class="size-3 opacity-70" />
          </button>

          {#if openDropdown === 'insert'}
            <div
              transition:scale={{ duration: 110, start: 0.96 }}
              role="menu"
              class="absolute top-full left-0 z-40 mt-1.5 w-56 rounded-xl border border-border-strong bg-bg-elevated p-1.5 shadow-xl"
            >
              <p
                class="px-2 py-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Struktur &amp; Konten
              </p>
              <button
                type="button"
                role="menuitem"
                onclick={openTableBuilder}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideTable class="size-3.5 text-fg-subtle" />
                <span>Tabel (Builder Modal)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('\n::alert{type="tip"}\n', '\n::\n', 'Tips berguna di sini.')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideLightbulb class="size-3.5 text-fg-subtle" />
                <span>Callout Alert (::alert)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection(
                    '\n::code-group\n```ts [TypeScript]\n',
                    '\n```\n\n```js [JavaScript]\nconsole.log("hello")\n```\n::\n',
                    'console.log("hello")'
                  )
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideLayers class="size-3.5 text-fg-subtle" />
                <span>Code Group Tabs</span>
              </button>

              <div class="my-1 h-px bg-border"></div>
              <p
                class="px-2 py-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Diagram &amp; Rumus
              </p>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection(
                    '\n```mermaid\nflowchart LR\n  A["',
                    '"] --> B["Selesai"]\n```\n',
                    'Mulai'
                  )
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideGitBranch class="size-3.5 text-fg-subtle" />
                <span>Diagram Mermaid.js</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection(
                    '\n```dbml\nTable ',
                    ' {\n  id int [pk]\n  name varchar\n  created_at timestamp\n}\n```\n',
                    'users'
                  )
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideDatabase class="size-3.5 text-fg-subtle" />
                <span>Database DBML</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection(
                    '\n```excalidraw\n{\n  "type": "excalidraw",\n  "version": 2,\n  "elements": ',
                    ',\n  "appState": {\n    "viewBackgroundColor": "#ffffff"\n  }\n}\n```\n',
                    '[]'
                  )
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucidePenTool class="size-3.5 text-fg-subtle" />
                <span>Whiteboard Excalidraw</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('\n$$\n', '\n$$\n', 'E = mc^2')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <LucideSigma class="size-3.5 shrink-0 text-fg-subtle" />
                <span>Formula LaTeX (Block)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={() => {
                  closeDropdown()
                  wrapSelection('$', '$', 'E = mc^2')
                }}
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
              >
                <span
                  class="flex size-3.5 items-center justify-center font-serif text-xs italic text-fg-subtle"
                >
                  x
                </span>
                <span>Formula LaTeX (Inline)</span>
              </button>
            </div>
          {/if}
        </div>

        <div class="mx-0.5 h-4 w-px bg-border"></div>

        <!-- Quick-access Table & Image buttons -->
        <UITooltip text="Pembuat Tabel (Modal)">
          <UIButton
            variant="ghost"
            size="icon"
            class="size-7"
            ariaLabel="Pembuat Tabel"
            onclick={openTableBuilder}
          >
            <LucideTable class="size-4" />
          </UIButton>
        </UITooltip>

        <input
          bind:this={imageInputEl}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          class="hidden"
          onchange={handleImageInputChange}
        />
        <UITooltip text="Unggah Gambar (atau Ctrl+V)">
          <UIButton
            variant="ghost"
            size="icon"
            class="size-7"
            disabled={uploadingImage}
            ariaLabel="Unggah gambar"
            onclick={() => imageInputEl?.click()}
          >
            {#if uploadingImage}
              <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
            {:else}
              <LucideImage class="size-4" />
            {/if}
          </UIButton>
        </UITooltip>

        <input
          bind:this={fileInputEl}
          type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.json,.xml,.md,.zip,.rar,.7z,.tar,.gz,.sql,.yaml,.yml,.mp3,.wav,.mp4,.webm"
          class="hidden"
          onchange={handleFileInputChange}
        />
        <UITooltip text="Unggah File (PDF, Office, ZIP, dll)" align="end">
          <UIButton
            variant="ghost"
            size="icon"
            class="size-7"
            disabled={uploadingFile}
            ariaLabel="Unggah file lampiran"
            onclick={() => fileInputEl?.click()}
          >
            {#if uploadingFile}
              <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
            {:else}
              <LucidePaperclip class="size-4" />
            {/if}
          </UIButton>
        </UITooltip>

        <div class="ml-auto flex items-center gap-2">
          <UITooltip text="Edit Metadata & Tags (Frontmatter)" align="end">
            <button
              type="button"
              aria-pressed={showFrontmatterForm}
              onclick={() => (showFrontmatterForm = !showFrontmatterForm)}
              class={cn(
                'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
                showFrontmatterForm
                  ? 'border-accent-strong/50 bg-accent-soft text-accent-strong'
                  : 'border-border bg-bg text-fg-muted hover:text-fg'
              )}
            >
              <LucideTag class="size-3.5" />
              <span class="hidden sm:inline">Meta</span>
            </button>
          </UITooltip>

          <span class="hidden text-[11px] text-fg-subtle lg:inline">
            Ketik <kbd class="rounded border border-border bg-bg px-1 py-0.5 font-mono">/</kbd>
            •
            <kbd class="rounded border border-border bg-bg px-1 py-0.5 font-mono">Ctrl+S</kbd>
            simpan
          </span>
        </div>
      </div>
    </div>
  </div>

  {#if showFrontmatterForm}
    <div
      class="grid grid-cols-1 gap-2.5 border-b border-border bg-bg-muted/35 px-4 py-2.5 sm:grid-cols-12"
    >
      <label class="flex flex-col gap-1 sm:col-span-4">
        <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
          Judul
        </span>
        <input
          type="text"
          value={frontmatterFields.title}
          oninput={(e) => patchFrontmatter({ title: (e.currentTarget as HTMLInputElement).value })}
          class="h-8 rounded-md border border-border bg-bg px-2.5 text-xs text-fg focus:border-accent-strong focus:outline-none"
        />
      </label>

      <label class="flex flex-col gap-1 sm:col-span-4">
        <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
          Deskripsi
        </span>
        <input
          type="text"
          value={frontmatterFields.description}
          oninput={(e) =>
            patchFrontmatter({ description: (e.currentTarget as HTMLInputElement).value })}
          class="h-8 rounded-md border border-border bg-bg px-2.5 text-xs text-fg focus:border-accent-strong focus:outline-none"
        />
      </label>

      <label class="flex flex-col gap-1 sm:col-span-1">
        <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
          Order
        </span>
        <input
          type="number"
          min="0"
          value={frontmatterFields.order}
          oninput={(e) =>
            patchFrontmatter({ order: Number((e.currentTarget as HTMLInputElement).value) || 0 })}
          class="h-8 rounded-md border border-border bg-bg px-2 text-center font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
        />
      </label>

      <div class="flex flex-col gap-1 sm:col-span-3">
        <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
          Tags
        </span>
        <div
          class="flex flex-wrap items-center gap-1 rounded-md border border-border bg-bg px-2 py-1"
        >
          {#each frontmatterFields.tags as tag (tag)}
            <span
              class="inline-flex items-center gap-1 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent-strong"
            >
              {tag}
              <button
                type="button"
                aria-label={`Hapus tag ${tag}`}
                onclick={() => removeFrontmatterTag(tag)}
                class="inline-flex cursor-pointer items-center hover:opacity-70"
              >
                <LucideX class="size-3" />
              </button>
            </span>
          {/each}
          <input
            type="text"
            bind:value={newTagInput}
            placeholder="+ tag"
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault()
                addFrontmatterTag()
              }
            }}
            class="h-6 min-w-14 flex-1 border-0 bg-transparent text-xs text-fg focus:outline-none"
          />
        </div>
      </div>
    </div>
  {/if}

  {#if validationError}
    <div
      transition:fade={{ duration: 120 }}
      class="border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-600 dark:text-red-400"
    >
      {validationError}
    </div>
  {/if}

  <!-- Smooth Sliding Split / Editor / Live (1:1) / Preview Panes -->
  <div
    bind:this={splitContainerEl}
    class={cn(
      'flex min-h-0 flex-1 overflow-hidden',
      isResizingSplit && 'cursor-col-resize select-none'
    )}
  >
    <div
      class={cn(
        'min-h-0 min-w-0 shrink-0 overflow-hidden motion-reduce:transition-none',
        !isResizingSplit && 'transition-[width,opacity] duration-300 ease-out',
        mode === 'editor' && 'w-full opacity-100',
        mode === 'split' && 'opacity-100',
        (mode === 'preview' || mode === 'live') && 'pointer-events-none w-0 opacity-0'
      )}
      style={mode === 'split' ? `width: ${splitRatio}%;` : undefined}
    >
      <div bind:this={editorHost} class="h-full w-full"></div>
    </div>

    {#if mode === 'split'}
      <!-- Expandable Center Divider -->
      <button
        type="button"
        aria-label={`Geser untuk mengubah lebar panel editor dan preview (${Math.round(splitRatio)}%)`}
        title="Seret untuk ubah ukuran • Klik 2x untuk reset 50/50"
        onmousedown={startSplitResize}
        ondblclick={() => (splitRatio = 50)}
        onkeydown={handleSplitDividerKeydown}
        class="group/divider relative z-20 -mx-1 flex h-full w-2 shrink-0 cursor-col-resize items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
      >
        <div
          class={cn(
            'h-full w-px transition-colors duration-150 motion-reduce:transition-none',
            isResizingSplit
              ? 'bg-accent-strong'
              : 'bg-border group-hover/divider:bg-accent-strong group-focus-visible/divider:bg-accent-strong'
          )}
        ></div>
        <div
          class={cn(
            'pointer-events-none absolute h-9 w-1 rounded-full transition-all duration-150 motion-reduce:transition-none',
            isResizingSplit
              ? 'scale-y-125 bg-accent-strong shadow-sm'
              : 'bg-border-strong group-hover/divider:scale-y-110 group-hover/divider:bg-accent-strong group-focus-visible/divider:bg-accent-strong'
          )}
        ></div>
      </button>
    {/if}

    <div
      class={cn(
        'min-h-0 min-w-0 overflow-hidden bg-bg motion-reduce:transition-none',
        !isResizingSplit && 'transition-[width,opacity] duration-300 ease-out',
        (mode === 'preview' || mode === 'live') && 'w-full shrink-0 opacity-100',
        mode === 'split' && 'flex-1 opacity-100',
        mode === 'editor' && 'pointer-events-none w-0 shrink-0 opacity-0'
      )}
    >
      {#if mode === 'live'}
        <DocLivePreview
          {draft}
          currentFilePath={doc.filePath}
          onChange={syncDraftFromLive}
          onSave={() => void saveDocument()}
        />
      {:else}
        <UIScrollArea class="h-full">
          <article
            bind:this={previewArticleEl}
            class="doc-prose mx-auto max-w-[48rem] px-6 py-8 lg:px-10"
          >
            {@html preview.html}
          </article>
        </UIScrollArea>
      {/if}
    </div>
  </div>

  <!-- Mobile Unified Expandable Bottom Bar (replaces subheader on mobile) -->
  {#if mobileToolsOpen}
    <button
      type="button"
      aria-label="Tutup panel alat edit"
      transition:fade={{ duration: 150 }}
      onclick={() => (mobileToolsOpen = false)}
      class="fixed inset-0 z-30 cursor-default border-0 bg-black/45 p-0 backdrop-blur-[1px] sm:hidden"
    ></button>
  {/if}

  <nav
    aria-label="Aksi editor mobile"
    class={cn(
      'fixed inset-x-0 bottom-0 z-40 flex flex-col border-t border-border bg-bg-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-[border-radius,box-shadow] duration-250 motion-reduce:transition-none sm:hidden',
      mobileToolsOpen ? 'rounded-t-2xl shadow-2xl' : 'rounded-t-none shadow-none'
    )}
  >
    <div class="flex h-14 shrink-0 items-center gap-2 px-2.5">
      <div class="flex min-w-0 flex-1 flex-col justify-center px-1">
        <div class="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            class={cn(
              'size-1.5 shrink-0 rounded-full',
              isDirty ? 'bg-amber-500 motion-safe:animate-pulse' : 'bg-accent-strong'
            )}
          ></span>
          <span class="truncate text-xs font-semibold text-fg">{doc.meta.title}</span>
        </div>
        <span class="truncate text-[10px] text-fg-subtle">
          {isDirty ? 'Belum disimpan' : 'Tersimpan'}
        </span>
      </div>

      <div class="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onclick={handleClose}
          aria-label="Tutup editor"
          title="Tutup"
          class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-bg text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
        >
          <LucideX class="size-4" />
        </button>

        <button
          type="button"
          disabled={pending || !isDirty}
          onclick={() => void resetDraftToSaved()}
          aria-label="Reset draf"
          title="Reset"
          class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-bg text-fg transition-colors hover:bg-bg-muted disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none"
        >
          <LucideRotateCcw class="size-4" />
        </button>

        <button
          type="button"
          onclick={() => (mobileToolsOpen = !mobileToolsOpen)}
          aria-label="Buka alat sisipkan dan format"
          aria-expanded={mobileToolsOpen}
          title="Sisipkan & Format"
          class={cn(
            'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors motion-reduce:transition-none',
            mobileToolsOpen
              ? 'border-accent-strong/50 bg-accent-soft text-accent-strong'
              : 'border-border bg-bg text-fg hover:bg-bg-muted'
          )}
        >
          <LucidePlus
            class={cn(
              'size-4 transition-transform duration-200 motion-reduce:transition-none',
              mobileToolsOpen && 'rotate-45'
            )}
          />
        </button>

        <button
          type="button"
          disabled={pending || !isDirty}
          onclick={() => void saveDocument()}
          aria-label="Simpan dokumen"
          title="Simpan"
          class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-accent-strong text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none"
        >
          {#if pending}
            <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
          {:else}
            <LucideSave class="size-4" />
          {/if}
        </button>
      </div>
    </div>

    {#if mobileToolsOpen}
      <div
        transition:slide={{ duration: 240 }}
        role="dialog"
        aria-modal="true"
        aria-label="Sisipkan dan format blok"
        class="flex h-[44dvh] flex-col overflow-hidden border-t border-border/80"
      >
        <div class="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-2">
          <p class="text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
            Sisipkan &amp; Format
          </p>
          <button
            type="button"
            onclick={() => (mobileToolsOpen = false)}
            aria-label="Tutup panel"
            class="cursor-pointer rounded-md p-1 text-fg-subtle hover:bg-bg-muted hover:text-fg"
          >
            <LucideX class="size-3.5" />
          </button>
        </div>

        <UIScrollArea class="min-h-0 flex-1 px-3 py-3">
          <div class="space-y-3">
            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Unggah &amp; Komponen
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    imageInputEl?.click()
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideImage class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Gambar</span>
                </button>
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    fileInputEl?.click()
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucidePaperclip class="size-3.5 shrink-0 text-accent-strong" />
                  <span>File</span>
                </button>
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    uiStore.openTableModal({
                      mode: 'create',
                      onInsert: (md) => appendLiveSnippet(md, 'Tabel')
                    })
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideTable class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Tabel</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet('> [!NOTE]\n> Tulis catatan di sini.', 'Callout')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideLightbulb class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Callout</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet('```ts\nconsole.log("Halo docvelt")\n```', 'Code Block')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSquareCode class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Code Block</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      '```mermaid\nflowchart LR\n  A["Mulai"] --> B["Selesai"]\n```',
                      'Mermaid'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideGitBranch class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Mermaid</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      '```dbml\nTable users {\n  id int [pk]\n  name varchar\n}\n```',
                      'DBML'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideDatabase class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>DBML</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet('```excalidraw\n{"elements":[]}\n```', 'Excalidraw')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucidePenTool class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Excalidraw</span>
                </button>
              </div>
            </div>

            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Blok Teks Cepat
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => appendLiveSnippet('## Judul Bagian', 'Heading')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideHeading2 class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Heading 2</span>
                </button>
                <button
                  type="button"
                  onclick={() => appendLiveSnippet('- Poin pertama\n- Poin kedua', 'List')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideList class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Bullet List</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet('- [ ] Tugas pertama\n- [x] Selesai', 'Checklist')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSquareCheck class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Checklist</span>
                </button>
                <button
                  type="button"
                  onclick={() => appendLiveSnippet('> Kutipan penting di sini.', 'Quote')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideQuote class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Quote</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet('**Teks tebal** dan *miring* dan `kode`', 'Teks Format')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideBold class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Bold / Italic</span>
                </button>
                <button
                  type="button"
                  onclick={() => appendLiveSnippet('[Judul Link](https://example.com)', 'Link')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideLink class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Link</span>
                </button>
              </div>
            </div>
          </div>
        </UIScrollArea>
      </div>
    {/if}
  </nav>
</div>

<!-- Slash Command (`/`) Popup -->
{#if slashMenu.open && filteredSlashCommands.length > 0}
  <div
    transition:scale={{ duration: 110, start: 0.96 }}
    role="listbox"
    aria-label="Perintah cepat Slash Command"
    class="fixed z-50 max-h-72 w-60 overflow-hidden rounded-xl border border-border-strong bg-bg-elevated p-1.5 shadow-2xl"
    style={`left: ${slashMenu.x}px; top: ${slashMenu.y}px;`}
  >
    <p class="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
      Slash Commands
    </p>
    <UIScrollArea class="max-h-60">
      <div class="space-y-0.5">
        {#each filteredSlashCommands as cmd, idx (cmd.id)}
          <button
            type="button"
            role="option"
            aria-selected={slashMenu.activeIndex === idx}
            onclick={() => applySlashCommand(cmd)}
            onmouseenter={() => (slashMenu = { ...slashMenu, activeIndex: idx })}
            class={cn(
              'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors motion-reduce:transition-none',
              slashMenu.activeIndex === idx
                ? 'bg-accent-soft text-accent-strong'
                : 'text-fg hover:bg-bg-muted'
            )}
          >
            <span class="truncate font-medium">{cmd.label}</span>
            <span class="shrink-0 font-mono text-[10px] opacity-65">{cmd.hint}</span>
          </button>
        {/each}
      </div>
    </UIScrollArea>
  </div>
{/if}

<!-- Grouped Right-Click Formatting Context Menu (appears when text is selected) -->
{#if contextMenu.open}
  <div
    bind:this={contextMenuEl}
    transition:scale={{ duration: 120, start: 0.95 }}
    role="menu"
    aria-label="Menu format teks terpilih"
    class="fixed z-50 w-60 rounded-xl border border-border-strong bg-bg-elevated p-2 shadow-2xl"
    style={`left: ${contextMenu.x}px; top: ${contextMenu.y}px;`}
  >
    <!-- Group 1: Heading H1 - H6 -->
    <p class="px-1.5 pb-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
      Heading (H1 – H6)
    </p>
    <div class="mb-1.5 grid grid-cols-6 gap-1">
      {#each [1, 2, 3, 4, 5, 6] as lvl (lvl)}
        <button
          type="button"
          role="menuitem"
          onclick={() => insertLinePrefix(`${'#'.repeat(lvl)} `, `Heading ${lvl}`)}
          class="cursor-pointer rounded-md border border-border bg-bg-muted/50 py-1 text-center font-mono text-[11px] font-semibold text-fg transition-colors hover:border-accent-strong hover:bg-accent-soft hover:text-accent-strong motion-reduce:transition-none"
        >
          H{lvl}
        </button>
      {/each}
    </div>

    <div class="my-1.5 h-px bg-border"></div>

    <!-- Group 2: Format Teks -->
    <p class="px-1.5 pb-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
      Format Teks
    </p>
    <div class="grid grid-cols-2 gap-0.5">
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('**', '**', 'tebal')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideBold class="size-3.5 text-fg-subtle" />
        <span>Bold</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('*', '*', 'miring')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideItalic class="size-3.5 text-fg-subtle" />
        <span>Italic</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('`', '`', 'kode')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideCode class="size-3.5 text-fg-subtle" />
        <span>Code</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('[', '](https://example.com)', 'teks tautan')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideLink class="size-3.5 text-fg-subtle" />
        <span>Link</span>
      </button>
    </div>

    <div class="my-1.5 h-px bg-border"></div>

    <!-- Group 3: Struktur & Tabel -->
    <p class="px-1.5 pb-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
      Struktur &amp; Blok
    </p>
    <div class="grid grid-cols-2 gap-0.5">
      <button
        type="button"
        role="menuitem"
        onclick={() => insertLinePrefix('- ', 'Item daftar')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideList class="size-3.5 text-fg-subtle" />
        <span>List</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => insertLinePrefix('> ', 'Kutipan')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideQuote class="size-3.5 text-fg-subtle" />
        <span>Quote</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('\n::alert{type="tip"}\n', '\n::\n', 'Tips berguna di sini.')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideLightbulb class="size-3.5 text-fg-subtle" />
        <span>Alert</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={openTableBuilder}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideTable class="size-3.5 text-fg-subtle" />
        <span>Tabel</span>
      </button>
    </div>

    <div class="my-1.5 h-px bg-border"></div>

    <!-- Group 4: Diagram & Rumus -->
    <p class="px-1.5 pb-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
      Diagram &amp; Rumus
    </p>
    <div class="grid grid-cols-2 gap-0.5">
      <button
        type="button"
        role="menuitem"
        onclick={() =>
          wrapSelection('\n```mermaid\nflowchart LR\n  A["', '"] --> B["End"]\n```\n', 'Start')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideGitBranch class="size-3.5 text-fg-subtle" />
        <span>Mermaid</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('$', '$', 'E = mc^2')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideSigma class="size-3.5 shrink-0 text-fg-subtle" />
        <span>LaTeX</span>
      </button>
    </div>
  </div>
{/if}
