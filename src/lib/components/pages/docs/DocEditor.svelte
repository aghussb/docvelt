<script lang="ts">
  import { invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { openSearchPanel } from '@codemirror/search'
  import { Compartment, EditorState, Prec } from '@codemirror/state'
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
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideSigma from '$lib/components/icons/lucide/LucideSigma.svelte'
  import LucideSparkles from '$lib/components/icons/lucide/LucideSparkles.svelte'
  import LucideSquareCheck from '$lib/components/icons/lucide/LucideSquareCheck.svelte'
  import LucideSquareCode from '$lib/components/icons/lucide/LucideSquareCode.svelte'
  import LucideStrikethrough from '$lib/components/icons/lucide/LucideStrikethrough.svelte'
  import LucideSubscript from '$lib/components/icons/lucide/LucideSubscript.svelte'
  import LucideSuperscript from '$lib/components/icons/lucide/LucideSuperscript.svelte'
  import LucideTable from '$lib/components/icons/lucide/LucideTable.svelte'
  import LucideUnderline from '$lib/components/icons/lucide/LucideUnderline.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import EditorToolbar from '$lib/components/toolbar/editor-toolbar/index.svelte'
  import ApiEndpointModal, {
    type HttpMethod
  } from '$lib/components/modals/api-endpoint-modal/index.svelte'
  import CodeBlockModal from '$lib/components/modals/code-block-modal/index.svelte'
  import CodeGroupModal from '$lib/components/modals/code-group-modal/index.svelte'
  import CustomAlertModal from '$lib/components/modals/custom-alert-modal/index.svelte'
  import DiagramPickerModal, {
    type DiagramTemplateItem
  } from '$lib/components/modals/diagram-picker-modal/index.svelte'
  import DiffModal from '$lib/components/modals/diff-modal/index.svelte'
  import FieldGroupModal, {
    type FieldDraftItem
  } from '$lib/components/modals/field-group-modal/index.svelte'
  import FileTreeModal from '$lib/components/modals/file-tree-modal/index.svelte'
  import type { FileTreeDraftNode } from '$lib/components/modals/file-tree-modal/TreeEditorNode.svelte'
  import TabsModal from '$lib/components/modals/tabs-modal/index.svelte'
  import TodoModal from '$lib/components/modals/todo-modal/index.svelte'
  import DocLivePreview from '$lib/components/pages/docs/DocLivePreview.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'
  import { snippetsStore } from '$lib/stores/snippets.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocDocument } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import {
    findApiBlockAt,
    findCodeGroupBlockAt,
    findDiffBlockAt,
    findFencedCodeBlockAt,
    findFieldGroupBlockAt,
    findFileTreeBlockAt,
    findTabsBlockAt,
    findTodoBlockAt
  } from '$lib/utils/editor-block-parsers'
  import { fuzzyFilter } from '$lib/utils/fuzzy'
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
    category: string
    snippet: string
    action?:
      | 'table'
      | 'upload-image'
      | 'upload-file'
      | 'custom-alert'
      | 'code-block'
      | 'code-group'
      | 'diff'
      | 'todo'
      | 'api'
      | 'field-group'
      | 'tabs'
      | 'file-tree'
      | 'diagram'
    wrap?: [string, string, string]
  }

  const MERMAID_TEMPLATES: Array<{
    id: string
    label: string
    hint: string
    snippet: string
  }> = [
    {
      id: 'mermaid-flowchart',
      label: 'Flowchart',
      hint: 'flowchart LR',
      snippet:
        '```mermaid\nflowchart LR\n  A["Mulai"] --> B{"Cek"}\n  B -->|Ya| C["Selesai"]\n  B -->|Tidak| A\n```'
    },
    {
      id: 'mermaid-sequence',
      label: 'Sequence Diagram',
      hint: 'sequenceDiagram',
      snippet:
        '```mermaid\nsequenceDiagram\n  actor User\n  participant App\n  User->>App: Kirim request\n  App-->>User: Respon 200 OK\n```'
    },
    {
      id: 'mermaid-er',
      label: 'ER Diagram',
      hint: 'erDiagram',
      snippet:
        '```mermaid\nerDiagram\n  USERS ||--o{ ORDERS : membuat\n  USERS {\n    int id PK\n    string name\n  }\n  ORDERS {\n    int id PK\n    int user_id FK\n  }\n```'
    },
    {
      id: 'mermaid-class',
      label: 'Class Diagram',
      hint: 'classDiagram',
      snippet:
        '```mermaid\nclassDiagram\n  class Dokumen {\n    +string title\n    +simpan()\n  }\n```'
    },
    {
      id: 'mermaid-state',
      label: 'State Diagram',
      hint: 'stateDiagram-v2',
      snippet:
        '```mermaid\nstateDiagram-v2\n  [*] --> Draf\n  Draf --> Terbit : Publish\n  Terbit --> [*]\n```'
    },
    {
      id: 'mermaid-gantt',
      label: 'Gantt Chart',
      hint: 'gantt',
      snippet:
        '```mermaid\ngantt\n  title Jadwal Proyek\n  dateFormat YYYY-MM-DD\n  section Tahap 1\n  Riset :a1, 2026-01-01, 5d\n  Pengembangan :after a1, 10d\n```'
    },
    {
      id: 'mermaid-pie',
      label: 'Pie Chart',
      hint: 'pie',
      snippet:
        '```mermaid\npie showData\n  title Distribusi Tugas\n  "Frontend" : 45\n  "Backend" : 35\n  "QA" : 20\n```'
    },
    {
      id: 'mermaid-mindmap',
      label: 'Mindmap',
      hint: 'mindmap',
      snippet:
        '```mermaid\nmindmap\n  root((Proyek))\n    Desain\n      UI\n      UX\n    Kode\n      Frontend\n      Backend\n```'
    },
    {
      id: 'mermaid-timeline',
      label: 'Timeline',
      hint: 'timeline',
      snippet:
        '```mermaid\ntimeline\n  title Roadmap\n  2026 Q1 : Riset & MVP\n  2026 Q2 : Rilis Beta\n  2026 Q3 : Rilis Publik\n```'
    },
    {
      id: 'mermaid-git',
      label: 'Git Graph',
      hint: 'gitGraph',
      snippet:
        '```mermaid\ngitGraph\n  commit\n  branch fitur\n  checkout fitur\n  commit\n  checkout main\n  merge fitur\n```'
    },
    {
      id: 'mermaid-journey',
      label: 'User Journey',
      hint: 'journey',
      snippet:
        '```mermaid\njourney\n  title Alur Pengguna\n  section Masuk\n    Buka beranda: 5: User\n    Cari dokumen: 4: User\n```'
    },
    {
      id: 'mermaid-quadrant',
      label: 'Quadrant Chart',
      hint: 'quadrantChart',
      snippet:
        '```mermaid\nquadrantChart\n  title Prioritas Fitur\n  x-axis Rendah --> Tinggi\n  y-axis Mudah --> Sulit\n  quadrant-1 Rencana\n  quadrant-2 Fokus Utama\n  "Search": [0.8, 0.3]\n  "Export": [0.6, 0.5]\n```'
    }
  ]

  const DBML_TEMPLATE_SOURCE = `Table users {\n  id int [pk]\n  name varchar\n  created_at timestamp\n}\n\nTable orders {\n  id int [pk]\n  user_id int [ref: > users.id]\n  total decimal\n}`

  const DIAGRAM_PICKER_ITEMS: DiagramTemplateItem[] = [
    ...MERMAID_TEMPLATES.map((t) => ({
      id: t.id,
      label: t.label,
      hint: t.hint,
      kind: 'mermaid' as const,
      source: t.snippet.replace(/^```mermaid\s*\n/, '').replace(/\n```\s*$/, ''),
      snippet: `\n${t.snippet}\n`
    })),
    {
      id: 'dbml',
      label: 'Database DBML',
      hint: 'dbml',
      kind: 'dbml',
      source: DBML_TEMPLATE_SOURCE,
      snippet: `\n\`\`\`dbml\n${DBML_TEMPLATE_SOURCE}\n\`\`\`\n`
    }
  ]

  let diagramModalOpen = $state(false)
  let customAlertModalOpen = $state(false)
  let codeBlockModalOpen = $state(false)
  let codeGroupModalOpen = $state(false)
  let diffModalOpen = $state(false)
  let fileTreeModalOpen = $state(false)
  let apiModalOpen = $state(false)
  let fieldGroupModalOpen = $state(false)
  let todoModalOpen = $state(false)
  let tabsModalOpen = $state(false)
  let editingTabsBlock = $state<{
    from: number
    to: number
    tabs: Array<{ label: string; icon?: string; content: string }>
  } | null>(null)
  let editingFileTree = $state<{
    from: number
    to: number
    title: string
    nodes: FileTreeDraftNode[]
  } | null>(null)
  let editingApiBlock = $state<{
    from: number
    to: number
    method: HttpMethod
    path: string
    body: string
  } | null>(null)
  let editingFieldGroup = $state<{
    from: number
    to: number
    fields: Array<Omit<FieldDraftItem, 'id'>>
  } | null>(null)
  let editingTodoBlock = $state<{
    from: number
    to: number
    title: string
    items: Array<{ text: string; checked: boolean }>
  } | null>(null)
  let editingCodeGroup = $state<{
    from: number
    to: number
    tabs: Array<{ label: string; lang: string; code: string }>
  } | null>(null)
  let editingDiffBlock = $state<{
    from: number
    to: number
    title: string
    before: string
    after: string
  } | null>(null)
  let editingCodeBlock = $state<{
    from: number
    to: number
    lang: string
    filename: string
    code: string
  } | null>(null)
  let docxInputEl = $state<HTMLInputElement | null>(null)
  let importingDocx = $state(false)
  let snippetModalOpen = $state(false)
  let newSnippetLabel = $state('')
  let newSnippetHint = $state('')
  let newSnippetContent = $state('')

  $effect(() => {
    snippetsStore.init()
  })

  function openSnippetModal() {
    closeToolbarCombo()
    const selected = cmView
      ? cmView.state.sliceDoc(cmView.state.selection.main.from, cmView.state.selection.main.to)
      : ''
    newSnippetLabel = ''
    newSnippetHint = ''
    newSnippetContent = selected
    snippetModalOpen = true
  }

  function saveNewSnippet() {
    if (!newSnippetLabel.trim() || !newSnippetContent.trim()) {
      toast.error('Nama dan isi snippet wajib diisi')
      return
    }
    snippetsStore.add({
      label: newSnippetLabel,
      hint: newSnippetHint || 'Snippet',
      content: newSnippetContent
    })
    toast.success(`Snippet "${newSnippetLabel.trim()}" disimpan`)
    snippetModalOpen = false
  }

  async function handleDocxImportChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file || importingDocx) return

    importingDocx = true
    const loadingId = toast.loading(`Mengonversi ${file.name} ke Markdown...`)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/docs/import-docx', { method: 'POST', body: formData })
      const payload = (await res.json()) as {
        success: boolean
        message?: string
        data?: { markdown: string; extractedImages: number }
      }
      toast.dismiss(loadingId)
      if (!res.ok || !payload.success || !payload.data?.markdown) {
        toast.error(payload.message || 'Gagal mengimpor file')
        return
      }
      stageSnippet(`\n${payload.data.markdown}\n`)
      const imgInfo =
        payload.data.extractedImages > 0
          ? ` (+${payload.data.extractedImages} gambar diekstrak ke images/)`
          : ''
      toast.success(`Berhasil mengimpor ${file.name}${imgInfo}`)
    } catch {
      toast.dismiss(loadingId)
      toast.error('Terjadi kesalahan saat mengimpor file')
    } finally {
      importingDocx = false
    }
  }

  const SLASH_COMMANDS: SlashCommand[] = [
    // Heading
    {
      id: 'h1',
      label: 'Heading 1',
      hint: '# Judul',
      category: 'Heading',
      snippet: '# Judul Utama'
    },
    {
      id: 'h2',
      label: 'Heading 2',
      hint: '## Judul',
      category: 'Heading',
      snippet: '## Judul Bagian'
    },
    {
      id: 'h3',
      label: 'Heading 3',
      hint: '### Subjudul',
      category: 'Heading',
      snippet: '### Subjudul'
    },
    {
      id: 'h4',
      label: 'Heading 4',
      hint: '#### Subjudul',
      category: 'Heading',
      snippet: '#### Subjudul'
    },
    {
      id: 'h5',
      label: 'Heading 5',
      hint: '##### Subjudul',
      category: 'Heading',
      snippet: '##### Subjudul'
    },
    {
      id: 'h6',
      label: 'Heading 6',
      hint: '###### Subjudul',
      category: 'Heading',
      snippet: '###### Subjudul'
    },

    // Format Teks
    {
      id: 'bold',
      label: 'Bold (Tebal)',
      hint: '**x**',
      category: 'Format',
      snippet: '**tebal**',
      wrap: ['**', '**', 'tebal']
    },
    {
      id: 'italic',
      label: 'Italic (Miring)',
      hint: '*x*',
      category: 'Format',
      snippet: '*miring*',
      wrap: ['*', '*', 'miring']
    },
    {
      id: 'underline',
      label: 'Underline',
      hint: '<u>x</u>',
      category: 'Format',
      snippet: '<u>garis bawah</u>',
      wrap: ['<u>', '</u>', 'garis bawah']
    },
    {
      id: 'strike',
      label: 'Strikethrough',
      hint: '~~x~~',
      category: 'Format',
      snippet: '~~coret~~',
      wrap: ['~~', '~~', 'coret']
    },
    {
      id: 'subscript',
      label: 'Subscript',
      hint: '<sub>x</sub>',
      category: 'Format',
      snippet: '<sub>sub</sub>',
      wrap: ['<sub>', '</sub>', 'sub']
    },
    {
      id: 'superscript',
      label: 'Superscript',
      hint: '<sup>x</sup>',
      category: 'Format',
      snippet: '<sup>sup</sup>',
      wrap: ['<sup>', '</sup>', 'sup']
    },
    {
      id: 'inline-code',
      label: 'Kode Inline',
      hint: '`kode`',
      category: 'Format',
      snippet: '`kode`',
      wrap: ['`', '`', 'kode']
    },
    {
      id: 'link',
      label: 'Tautan (Link)',
      hint: '[teks](url)',
      category: 'Format',
      snippet: '[teks tautan](https://example.com)',
      wrap: ['[', '](https://example.com)', 'teks tautan']
    },
    {
      id: 'wikilink',
      label: 'Wiki-link',
      hint: '[[slug]]',
      category: 'Format',
      snippet: '[[docvelt/index|Beranda]]'
    },

    // Blok & Callout
    {
      id: 'list',
      label: 'Bullet List',
      hint: '- Item',
      category: 'Blok',
      snippet: '- Item daftar'
    },
    {
      id: 'task',
      label: 'Task List',
      hint: '- [ ] Tugas',
      category: 'Blok',
      snippet: '- [ ] Tugas baru'
    },
    {
      id: 'quote',
      label: 'Kutipan (Quote)',
      hint: '> Kutipan',
      category: 'Blok',
      snippet: '> Kutipan'
    },
    {
      id: 'gh-note',
      label: 'GitHub Note',
      hint: '[!NOTE]',
      category: 'Blok',
      snippet: '> [!NOTE]\n> Informasi latar belakang.'
    },
    {
      id: 'gh-tip',
      label: 'GitHub Tip',
      hint: '[!TIP]',
      category: 'Blok',
      snippet: '> [!TIP]\n> Saran atau praktik terbaik.'
    },
    {
      id: 'gh-important',
      label: 'GitHub Important',
      hint: '[!IMPORTANT]',
      category: 'Blok',
      snippet: '> [!IMPORTANT]\n> Syarat penting.'
    },
    {
      id: 'gh-warning',
      label: 'GitHub Warning',
      hint: '[!WARNING]',
      category: 'Blok',
      snippet: '> [!WARNING]\n> Perlu diwaspadai.'
    },
    {
      id: 'gh-caution',
      label: 'GitHub Caution',
      hint: '[!CAUTION]',
      category: 'Blok',
      snippet: '> [!CAUTION]\n> Tindakan berisiko tinggi.'
    },
    {
      id: 'alert-tip',
      label: 'Custom Alert (::alert)',
      hint: '::alert',
      category: 'Blok',
      snippet: '::alert{type="tip"}\nTulis tips di sini.\n::',
      action: 'custom-alert'
    },
    {
      id: 'card-group',
      label: 'Kartu Link (::card-group)',
      hint: '::card',
      category: 'Blok',
      snippet:
        '::card-group\n\n::card{title="Panduan" icon="book" to="/docs/test/01-pengenalan"}\nRingkasan singkat `dokumen`\n::\n\n::card{title="Eksternal" icon="globe" to="https://svelte.dev/docs/kit" target="_blank"}\nBuka tautan `eksternal`\n::\n\n::'
    },
    {
      id: 'todo-card',
      label: 'Kartu Todo Interaktif (::todo)',
      hint: '::todo',
      category: 'Blok',
      snippet: '::todo{title="Daftar Tugas"}\n\n- [ ] Tugas pertama\n- [ ] Tugas kedua\n\n::',
      action: 'todo'
    },
    {
      id: 'steps',
      label: 'Langkah-langkah (::steps)',
      hint: '::steps',
      category: 'Blok',
      snippet:
        '::steps{level="3"}\n\n### Langkah Pertama\n\nDeskripsi singkat langkah pertama.\n\n```bash\nnpm install\n```\n\n### Langkah Kedua\n\nDeskripsi singkat langkah kedua.\n\n```bash\nnpm run dev\n```\n\n::'
    },
    {
      id: 'collapsible',
      label: 'Accordion / Collapsible (::collapsible)',
      hint: '::collapsible',
      category: 'Blok',
      snippet:
        '::collapsible{title="Detail Tambahan" open="false"}\n\nTulis konten tersembunyi, kode, atau daftar di sini.\n\n::'
    },
    {
      id: 'tabs',
      label: 'Tabs Konten (::tabs)',
      hint: '::tabs',
      category: 'Blok',
      snippet:
        '::tabs\n\n::tab{label="Ringkasan"}\nKonten tab pertama.\n::\n\n::tab{label="Contoh"}\nKonten tab kedua.\n::\n\n::',
      action: 'tabs'
    },
    {
      id: 'file-tree',
      label: 'Struktur File (File Tree)',
      hint: 'tree',
      category: 'Blok',
      snippet: '```tree [File Tree]\nmy-project/\n└── src/\n```',
      action: 'file-tree'
    },
    {
      id: 'badge',
      label: 'Badge Status (:badge)',
      hint: ':badge',
      category: 'Blok',
      snippet: ':badge[BARU]{color="green"}'
    },
    {
      id: 'api',
      label: 'Endpoint API (::api)',
      hint: '::api',
      category: 'Blok',
      snippet:
        '::api{method="GET" path="/api/v1/users"}\n\nMengambil daftar pengguna aktif.\n\n```json\n{ "data": [] }\n```\n\n::',
      action: 'api'
    },
    {
      id: 'changelog',
      label: 'Changelog Rilis (::changelog)',
      hint: '::changelog',
      category: 'Blok',
      snippet:
        '::changelog{version="v1.0.0" date="2026-12-24"}\n\n- :badge[FITUR]{color="green"} Tambah komponen dokumentasi baru.\n- :badge[FIX]{color="amber"} Perbaiki bug tampilan mobile.\n\n::'
    },
    {
      id: 'field-group',
      label: 'Parameter / Props (::field-group)',
      hint: '::field-group',
      category: 'Blok',
      snippet:
        '::field-group\n::field{name="apiKey" type="string" required="true"}\nKunci otentikasi API.\n::\n::field{name="timeout" type="number" default="5000"}\nBatas waktu request dalam milidetik.\n::\n::',
      action: 'field-group'
    },
    {
      id: 'diff',
      label: 'Perbandingan Kode (::diff)',
      hint: '::diff',
      category: 'Blok',
      snippet:
        '::diff{title="src/config.ts"}\n- const port = 3000\n+ const port = 3479\n  const host = \'localhost\'\n::',
      action: 'diff'
    },
    {
      id: 'abbr',
      label: 'Tooltip Istilah (:abbr)',
      hint: ':abbr',
      category: 'Blok',
      snippet: ':abbr[SSR]{title="Server-Side Rendering"}'
    },
    {
      id: 'footnote',
      label: 'Catatan Kaki ([^1])',
      hint: '[^1]',
      category: 'Blok',
      snippet:
        'Contoh kalimat dengan catatan kaki[^1].\n\n[^1]: Penjelasan catatan kaki di bagian bawah.'
    },
    {
      id: 'code',
      label: 'Blok Kode',
      hint: '```ts',
      category: 'Blok',
      snippet: '```ts\nconsole.log("hello")\n```',
      action: 'code-block'
    },
    {
      id: 'code-group',
      label: 'Code Group Tabs',
      hint: '::code-group',
      category: 'Blok',
      snippet:
        '::code-group\n```ts [TypeScript]\nconsole.log("hello")\n```\n\n```js [JavaScript]\nconsole.log("hello")\n```\n::',
      action: 'code-group'
    },
    {
      id: 'diagram-picker',
      label: 'Pilih Diagram (Modal)',
      hint: 'Mermaid / DBML',
      category: 'Diagram',
      snippet: '',
      action: 'diagram'
    },

    // Diagram (All Mermaid.js types + DBML)
    ...MERMAID_TEMPLATES.map((t) => ({
      id: t.id,
      label: `Mermaid: ${t.label}`,
      hint: t.hint,
      category: 'Diagram',
      snippet: t.snippet
    })),
    {
      id: 'dbml',
      label: 'Database DBML',
      hint: '```dbml',
      category: 'Diagram',
      snippet: '```dbml\nTable users {\n  id int [pk]\n  name varchar\n}\n```'
    },
    {
      id: 'excalidraw',
      label: 'Whiteboard Excalidraw',
      hint: 'Canvas',
      category: 'Canvas',
      snippet:
        '```excalidraw\n{\n  "type": "excalidraw",\n  "version": 2,\n  "elements": [],\n  "appState": {\n    "viewBackgroundColor": "#ffffff"\n  }\n}\n```'
    },

    // Formula
    {
      id: 'latex-block',
      label: 'Formula LaTeX (Block)',
      hint: '$$...$$',
      category: 'Formula',
      snippet: '$$\nE = mc^2\n$$'
    },
    {
      id: 'latex-inline',
      label: 'Formula LaTeX (Inline)',
      hint: '$...$',
      category: 'Formula',
      snippet: '$E = mc^2$',
      wrap: ['$', '$', 'E = mc^2']
    },

    // Media & Modal
    {
      id: 'table',
      label: 'Tabel (Builder Modal)',
      hint: 'Modal',
      category: 'Media',
      snippet: '',
      action: 'table'
    },
    {
      id: 'upload-image',
      label: 'Unggah Gambar',
      hint: 'File',
      category: 'Media',
      snippet: '',
      action: 'upload-image'
    },
    {
      id: 'upload-file',
      label: 'Unggah File / Lampiran',
      hint: 'File',
      category: 'Media',
      snippet: '',
      action: 'upload-file'
    }
  ]

  let toolbarComboOpen = $state(false)
  let toolbarComboQuery = $state('')
  let toolbarComboActive = $state(0)
  let toolbarComboEl = $state<HTMLElement>()

  const allSlashCommands = $derived<SlashCommand[]>([
    ...snippetsStore.items.map((s) => ({
      id: s.id,
      label: s.label,
      hint: s.hint,
      category: 'Snippet',
      snippet: s.content
    })),
    ...SLASH_COMMANDS
  ])

  const filteredToolbarCommands = $derived.by(() => {
    const q = toolbarComboQuery.trim().toLowerCase()
    if (!q) return allSlashCommands
    return allSlashCommands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.hint.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    )
  })

  function closeToolbarCombo() {
    toolbarComboOpen = false
    toolbarComboQuery = ''
    toolbarComboActive = 0
  }

  onClickOutside(
    () => toolbarComboEl,
    () => {
      if (toolbarComboOpen) closeToolbarCombo()
    }
  )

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
    if (!q) return allSlashCommands
    const compactQ = q.replace(/\s+/g, '')
    return fuzzyFilter(allSlashCommands, compactQ, (c) => {
      const compactLabel = c.label.toLowerCase().replace(/\s+/g, '')
      const compactHint = c.hint.toLowerCase().replace(/\s+/g, '')
      return `${compactLabel} ${c.label} ${compactHint} ${c.hint} ${c.id} ${c.category}`
    })
  })

  function closeSlashMenu() {
    if (slashMenu.open) slashMenu = { ...slashMenu, open: false, query: '', activeIndex: 0 }
  }

  function getFrontmatterEndOffset(text: string): number {
    if (!text.startsWith('---\n') && !text.startsWith('---\r\n')) return 0
    const closeMatch = /\r?\n---(?:\r?\n|$)/.exec(text.slice(3))
    if (!closeMatch || closeMatch.index === undefined) return 0
    return 3 + closeMatch.index + closeMatch[0].length
  }

  function isCursorInFrontmatter(): boolean {
    if (!cmView) return false
    const fmEnd = getFrontmatterEndOffset(cmView.state.doc.toString())
    if (fmEnd === 0) return false
    return cmView.state.selection.main.from < fmEnd
  }

  function blockIfInFrontmatter(): boolean {
    if (!isCursorInFrontmatter()) return false
    toast.warning(
      'Tidak bisa menyisipkan konten di dalam area frontmatter. Pindahkan kursor ke bawah garis ---.'
    )
    return true
  }

  function applySlashCommand(cmd: SlashCommand, fromToolbar = false) {
    if (blockIfInFrontmatter()) {
      closeSlashMenu()
      closeToolbarCombo()
      return
    }
    if (!fromToolbar && cmView) {
      cmView.dispatch({ changes: { from: slashMenu.from, to: slashMenu.to, insert: '' } })
      closeSlashMenu()
    } else if (fromToolbar) {
      closeToolbarCombo()
    }

    if (cmd.action === 'table') {
      openTableBuilder()
      return
    }
    if (cmd.action === 'upload-image') {
      imageInputEl?.click()
      return
    }
    if (cmd.action === 'upload-file') {
      fileInputEl?.click()
      return
    }
    if (cmd.action === 'custom-alert') {
      customAlertModalOpen = true
      return
    }
    if (cmd.action === 'code-block') {
      editingCodeBlock = null
      codeBlockModalOpen = true
      return
    }
    if (cmd.action === 'code-group') {
      editingCodeGroup = null
      codeGroupModalOpen = true
      return
    }
    if (cmd.action === 'diff') {
      editingDiffBlock = null
      diffModalOpen = true
      return
    }
    if (cmd.action === 'todo') {
      editingTodoBlock = null
      todoModalOpen = true
      return
    }
    if (cmd.action === 'api') {
      editingApiBlock = null
      apiModalOpen = true
      return
    }
    if (cmd.action === 'field-group') {
      editingFieldGroup = null
      fieldGroupModalOpen = true
      return
    }
    if (cmd.action === 'tabs') {
      editingTabsBlock = null
      tabsModalOpen = true
      return
    }
    if (cmd.action === 'file-tree') {
      editingFileTree = null
      fileTreeModalOpen = true
      return
    }
    if (cmd.action === 'diagram') {
      diagramModalOpen = true
      return
    }
    if (fromToolbar && cmd.wrap && cmView) {
      wrapSelection(cmd.wrap[0], cmd.wrap[1], cmd.wrap[2])
      return
    }

    if (!cmView) {
      draft = `${draft}\n${cmd.snippet}`
      return
    }

    const pos = cmView.state.selection.main
    cmView.dispatch({
      changes: { from: pos.from, to: pos.to, insert: cmd.snippet },
      selection: { anchor: pos.from + cmd.snippet.length }
    })
    cmView.focus()
  }

  function handleToolbarComboKeydown(event: KeyboardEvent) {
    if (event.key === 'Tab') {
      event.preventDefault()
      toolbarComboOpen = true
      if (filteredToolbarCommands.length > 0) {
        const delta = event.shiftKey ? -1 : 1
        toolbarComboActive =
          (toolbarComboActive + delta + filteredToolbarCommands.length) %
          filteredToolbarCommands.length
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      toolbarComboOpen = true
      if (filteredToolbarCommands.length > 0) {
        toolbarComboActive = (toolbarComboActive + 1) % filteredToolbarCommands.length
      }
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      toolbarComboOpen = true
      if (filteredToolbarCommands.length > 0) {
        toolbarComboActive =
          (toolbarComboActive - 1 + filteredToolbarCommands.length) % filteredToolbarCommands.length
      }
      return
    }
    if (event.key === 'Enter') {
      if (filteredToolbarCommands.length === 0) return
      event.preventDefault()
      const picked = filteredToolbarCommands[toolbarComboActive] ?? filteredToolbarCommands[0]
      if (picked) applySlashCommand(picked, true)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeToolbarCombo()
      cmView?.focus()
    }
  }

  type ToolbarDropdown = 'content' | 'alert' | 'code' | 'visual' | null
  let openDropdown = $state<ToolbarDropdown>(null)
  let toolbarGroupEl = $state<HTMLElement>()

  const ALERT_ITEMS: Array<{
    id: string
    label: string
    hint?: string
    category: string
    dot?: string
    action: () => void
  }> = [
    {
      id: 'alert',
      label: 'Custom Alert',
      hint: '::alert',
      category: 'Callout',
      action: () => {
        customAlertModalOpen = true
      }
    },
    {
      id: 'gh-note',
      label: 'Note',
      hint: '[!NOTE]',
      dot: 'bg-sky-500',
      category: 'GitHub Alert',
      action: () => wrapSelection('\n> [!NOTE]\n> ', '\n', 'Informasi latar belakang.')
    },
    {
      id: 'gh-tip',
      label: 'Tip',
      hint: '[!TIP]',
      dot: 'bg-emerald-500',
      category: 'GitHub Alert',
      action: () => wrapSelection('\n> [!TIP]\n> ', '\n', 'Saran atau praktik terbaik.')
    },
    {
      id: 'gh-important',
      label: 'Important',
      hint: '[!IMPORTANT]',
      dot: 'bg-violet-500',
      category: 'GitHub Alert',
      action: () => wrapSelection('\n> [!IMPORTANT]\n> ', '\n', 'Syarat penting.')
    },
    {
      id: 'gh-warning',
      label: 'Warning',
      hint: '[!WARNING]',
      dot: 'bg-amber-500',
      category: 'GitHub Alert',
      action: () => wrapSelection('\n> [!WARNING]\n> ', '\n', 'Perlu diwaspadai.')
    },
    {
      id: 'gh-caution',
      label: 'Caution',
      hint: '[!CAUTION]',
      dot: 'bg-rose-500',
      category: 'GitHub Alert',
      action: () => wrapSelection('\n> [!CAUTION]\n> ', '\n', 'Tindakan berisiko tinggi.')
    }
  ]

  const LIST_ITEMS: Array<{
    id: string
    label: string
    hint?: string
    category: string
    action: () => void
  }> = [
    {
      id: 'bullet',
      label: 'Bullet List',
      category: 'Daftar',
      action: () => insertLinePrefix('- ', 'Item daftar')
    },
    {
      id: 'task',
      label: 'Task List',
      category: 'Daftar',
      action: () => insertLinePrefix('- [ ] ', 'Tugas baru')
    },
    {
      id: 'todo-card',
      label: 'Kartu Todo Interaktif (::todo)',
      hint: '::todo',
      category: 'Daftar',
      action: () => {
        editingTodoBlock = null
        todoModalOpen = true
      }
    },
    {
      id: 'quote',
      label: 'Kutipan (Quote)',
      category: 'Daftar',
      action: () => insertLinePrefix('> ', 'Kutipan')
    }
  ]

  const LAYOUT_ITEMS: Array<{
    id: string
    label: string
    hint?: string
    category: string
    action: () => void
  }> = [
    {
      id: 'card-group',
      label: 'Kartu Link (::card-group)',
      hint: '::card',
      category: 'Komponen',
      action: () =>
        wrapSelection(
          '\n::card-group\n\n::card{title="',
          '" icon="book" to="/docs/test/01-pengenalan"}\nDeskripsi singkat `modul`\n::\n\n::card{title="Dokumentasi" icon="globe" to="https://svelte.dev/docs/kit" target="_blank"}\nTautan `eksternal`\n::\n\n::\n',
          'Judul Kartu'
        )
    },
    {
      id: 'steps',
      label: 'Langkah-langkah (::steps)',
      hint: '::steps',
      category: 'Komponen',
      action: () =>
        wrapSelection(
          '\n::steps{level="3"}\n\n### ',
          '\n\nDeskripsi langkah pertama.\n\n```bash\nnpm install\n```\n\n### Langkah Kedua\n\nDeskripsi langkah kedua.\n\n::\n',
          'Langkah Pertama'
        )
    },
    {
      id: 'collapsible',
      label: 'Accordion / Collapsible (::collapsible)',
      hint: '::collapsible',
      category: 'Komponen',
      action: () =>
        wrapSelection(
          '\n::collapsible{title="',
          '" open="false"}\n\nTulis konten tersembunyi di sini.\n\n::\n',
          'Detail Tambahan'
        )
    },
    {
      id: 'tabs',
      label: 'Tabs Konten (::tabs)',
      hint: '::tabs',
      category: 'Komponen',
      action: () => {
        editingTabsBlock = null
        tabsModalOpen = true
      }
    },
    {
      id: 'file-tree',
      label: 'Struktur File (File Tree)',
      hint: 'tree',
      category: 'Komponen',
      action: () => {
        editingFileTree = null
        fileTreeModalOpen = true
      }
    }
  ]

  const REFERENCE_ITEMS: Array<{
    id: string
    label: string
    hint?: string
    category: string
    action: () => void
  }> = [
    {
      id: 'api',
      label: 'Endpoint API (::api)',
      hint: '::api',
      category: 'Referensi',
      action: () => {
        editingApiBlock = null
        apiModalOpen = true
      }
    },
    {
      id: 'field-group',
      label: 'Parameter / Props (::field-group)',
      hint: '::field-group',
      category: 'Referensi',
      action: () => {
        editingFieldGroup = null
        fieldGroupModalOpen = true
      }
    },
    {
      id: 'changelog',
      label: 'Changelog Rilis (::changelog)',
      hint: '::changelog',
      category: 'Referensi',
      action: () =>
        wrapSelection(
          '\n::changelog{version="',
          '" date="2026-12-24"}\n\n- :badge[FITUR]{color="green"} Deskripsi perubahan.\n\n::\n',
          'v1.0.0'
        )
    },
    {
      id: 'badge',
      label: 'Badge Status (:badge)',
      hint: ':badge',
      category: 'Referensi',
      action: () => wrapSelection(':badge[', ']{color="green"}', 'BARU')
    },
    {
      id: 'abbr',
      label: 'Tooltip Istilah (:abbr)',
      hint: ':abbr',
      category: 'Referensi',
      action: () => wrapSelection(':abbr[', ']{title="Server-Side Rendering"}', 'SSR')
    },
    {
      id: 'footnote',
      label: 'Catatan Kaki ([^1])',
      hint: '[^1]',
      category: 'Referensi',
      action: () =>
        wrapSelection('', '[^1]\n\n[^1]: Isi catatan kaki di sini.\n', 'Kalimat referensi')
    }
  ]

  const CODE_ITEMS: Array<{
    id: string
    label: string
    hint?: string
    category: string
    action: () => void
  }> = [
    {
      id: 'code-inline',
      label: 'Kode Inline',
      hint: '`x`',
      category: 'Kode',
      action: () => wrapSelection('`', '`', 'kode')
    },
    {
      id: 'code-block',
      label: 'Blok Kode',
      hint: '```',
      category: 'Kode',
      action: () => {
        editingCodeBlock = null
        codeBlockModalOpen = true
      }
    },
    {
      id: 'code-group',
      label: 'Code Group Tabs',
      hint: '::code-group',
      category: 'Kode',
      action: () => {
        editingCodeGroup = null
        codeGroupModalOpen = true
      }
    },
    {
      id: 'diff',
      label: 'Perbandingan Kode (::diff)',
      hint: '::diff',
      category: 'Kode',
      action: () => {
        editingDiffBlock = null
        diffModalOpen = true
      }
    }
  ]

  onClickOutside(
    () => toolbarGroupEl,
    () => {
      if (openDropdown) {
        openDropdown = null
      }
    }
  )

  function toggleDropdown(name: Exclude<ToolbarDropdown, null>) {
    if (openDropdown === name) {
      openDropdown = null
    } else {
      openDropdown = name
    }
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
    renderMarkdown(debouncedDraft.current, {
      currentFilePath: doc.filePath,
      allowBlobUrls: true
    })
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

  interface PendingUpload {
    kind: 'image' | 'file'
    file: File
    tempUrl: string
    name: string
    size: string
    date: string
  }

  const pendingUploads = new Map<string, PendingUpload>()

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function todayIsoDate(): string {
    return new Date().toISOString().slice(0, 10)
  }

  function revokeAllPendingUploads() {
    for (const item of pendingUploads.values()) {
      URL.revokeObjectURL(item.tempUrl)
    }
    pendingUploads.clear()
  }

  $effect(() => {
    return () => {
      revokeAllPendingUploads()
    }
  })

  function stageSnippet(snippet: string) {
    if (blockIfInFrontmatter()) return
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
  }

  async function uploadAndInsertFile(file: File) {
    if (uploadingFile) return
    uploadingFile = true
    try {
      const tempUrl = URL.createObjectURL(file)
      const size = formatFileSize(file.size)
      const date = todayIsoDate()
      pendingUploads.set(tempUrl, {
        kind: 'file',
        file,
        tempUrl,
        name: file.name,
        size,
        date
      })
      const snippet = `\n::file{url="${tempUrl}" name="${file.name}" size="${size}" date="${date}"}\n`
      stageSnippet(snippet)
      toast.info(`File ${file.name} ditambahkan sementara (diunggah saat Simpan)`)
    } catch {
      toast.error('Gagal menyiapkan file sementara')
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
    try {
      const tempUrl = URL.createObjectURL(file)
      const size = formatFileSize(file.size)
      const date = todayIsoDate()
      pendingUploads.set(tempUrl, {
        kind: 'image',
        file,
        tempUrl,
        name: file.name,
        size,
        date
      })
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'gambar'
      const snippet = `![${alt}](${tempUrl})`
      stageSnippet(snippet)
      toast.info('Gambar ditambahkan sementara (diunggah saat Simpan)')
    } catch {
      toast.error('Gagal menyiapkan gambar sementara')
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
    let uploadToastId: string | number | undefined
    try {
      let nextContent = draft
      const activeUploads = Array.from(pendingUploads.values()).filter((u) =>
        nextContent.includes(u.tempUrl)
      )

      if (activeUploads.length > 0) {
        uploadToastId = toast.loading(`Mengunggah ${activeUploads.length} media...`)
        for (const item of activeUploads) {
          if (item.kind === 'image') {
            const up = await apiUploadImage(item.file)
            if (!up.success || !up.data?.url) {
              throw new Error(up.message || `Gagal mengunggah gambar ${item.name}`)
            }
            nextContent = nextContent.replaceAll(item.tempUrl, up.data.url)
          } else {
            const up = await apiUploadFile(item.file)
            if (!up.success || !up.data?.url) {
              throw new Error(up.message || `Gagal mengunggah file ${item.name}`)
            }
            nextContent = nextContent.replaceAll(item.tempUrl, up.data.url)
          }
        }
        toast.dismiss(uploadToastId)
        uploadToastId = undefined
      }

      const res = await apiUpdateDoc(doc.slug, nextContent)
      if (!res.success) {
        toast.error(res.message)
        return
      }

      draft = nextContent
      if (cmView) {
        const current = cmView.state.doc.toString()
        if (current !== nextContent) {
          cmView.dispatch({
            changes: { from: 0, to: current.length, insert: nextContent }
          })
        }
      }
      revokeAllPendingUploads()

      const updated = res.data as DocDocument
      savedSnapshot = updated.raw
      await clearDraft(doc.slug)
      toast.success('Perubahan berhasil disimpan')
      onSaved?.(updated)
      await invalidateAll()
      onClose()
    } catch (err) {
      if (uploadToastId !== undefined) toast.dismiss(uploadToastId)
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan perubahan ke disk')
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
    revokeAllPendingUploads()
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
          Prec.highest(
            keymap.of([
              {
                key: 'Mod-s',
                run: () => {
                  void saveDocument()
                  return true
                }
              },
              {
                key: 'Tab',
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
                key: 'Shift-Tab',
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
            ])
          ),
          EditorView.domEventHandlers({
            contextmenu: (event, editorView) => {
              const { from, to } = editorView.state.selection.main
              if (from === to) {
                closeContextMenu()
                return false
              }
              event.preventDefault()
              const menuWidth = 248
              const menuHeight = 340
              const x = Math.min(event.clientX, Math.max(8, window.innerWidth - menuWidth - 8))
              const y = Math.min(event.clientY, Math.max(8, window.innerHeight - menuHeight - 8))
              contextMenu = { open: true, x, y }
              return true
            },
            mousedown: () => {
              closeContextMenu()
              return false
            },
            click: (event, view) => {
              if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey)
                return false
              const sel = view.state.selection.main
              if (!sel.empty) return false
              const pos = view.posAtCoords({ x: event.clientX, y: event.clientY })
              if (pos === null) return false
              const docText = view.state.doc.toString()
              const cg = findCodeGroupBlockAt(docText, pos)
              if (cg) {
                editingCodeGroup = cg
                codeGroupModalOpen = true
                return true
              }
              const df = findDiffBlockAt(docText, pos)
              if (df) {
                editingDiffBlock = df
                diffModalOpen = true
                return true
              }
              const api = findApiBlockAt(docText, pos)
              if (api) {
                editingApiBlock = api
                apiModalOpen = true
                return true
              }
              const fg = findFieldGroupBlockAt(docText, pos)
              if (fg) {
                editingFieldGroup = fg
                fieldGroupModalOpen = true
                return true
              }
              const td = findTodoBlockAt(docText, pos)
              if (td) {
                editingTodoBlock = td
                todoModalOpen = true
                return true
              }
              const tb = findTabsBlockAt(docText, pos)
              if (tb) {
                editingTabsBlock = tb
                tabsModalOpen = true
                return true
              }
              const ft = findFileTreeBlockAt(docText, pos)
              if (ft) {
                editingFileTree = ft
                fileTreeModalOpen = true
                return true
              }
              const found = findFencedCodeBlockAt(docText, pos)
              if (found) {
                editingCodeBlock = found
                codeBlockModalOpen = true
                return true
              }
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
                  const menuWidth = 288
                  const menuHeight = 336
                  const x = Math.min(
                    Math.max(8, coords.left),
                    Math.max(8, window.innerWidth - menuWidth - 8)
                  )
                  const spaceBelow = window.innerHeight - coords.bottom
                  const preferAbove = spaceBelow < menuHeight + 12 && coords.top > spaceBelow
                  const rawY = preferAbove ? coords.top - menuHeight - 6 : coords.bottom + 6
                  const y = Math.min(
                    Math.max(8, rawY),
                    Math.max(8, window.innerHeight - menuHeight - 8)
                  )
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
    if (blockIfInFrontmatter()) return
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
    if (blockIfInFrontmatter()) return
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

  /**
   * Turns ONLY the selected text into its own standalone Markdown block (heading, list, quote, alert),
   * moving any text before the selection above it and any text after the selection below it.
   */
  function isolateSelectedBlock(prefix: string, suffix = '', placeholder = 'Teks') {
    closeContextMenu()
    if (!cmView) return
    if (blockIfInFrontmatter()) return
    const doc = cmView.state.doc
    const { from, to } = cmView.state.selection.main
    if (from === to) {
      if (suffix) wrapSelection(`\n${prefix}`, `${suffix}\n`, placeholder)
      else insertLinePrefix(prefix, placeholder)
      return
    }

    const startLine = doc.lineAt(from)
    const endLine = doc.lineAt(to)
    const before = doc.sliceString(startLine.from, from).trimEnd()
    const rawSelected = doc.sliceString(from, to)
    const selected = rawSelected.trim() || placeholder
    const after = doc.sliceString(to, endLine.to).trimStart()

    let block: string
    if (suffix) {
      block = `${prefix}${selected}${suffix}`
    } else if (/^#{1,6}\s$/.test(prefix)) {
      const flat = selected.replace(/\s*\n\s*/g, ' ').replace(/^#{1,6}\s+/, '')
      block = `${prefix}${flat}`
    } else {
      block = selected
        .split('\n')
        .map((line) => {
          const trimmed = line.trim()
          if (!trimmed) return ''
          return trimmed.startsWith(prefix) ? trimmed : `${prefix}${trimmed}`
        })
        .join('\n')
    }

    const parts: string[] = []
    if (before) parts.push(before)
    parts.push(block)
    if (after) parts.push(after)

    const replacement = parts.join('\n\n')
    const blockStartOffset = before ? before.length + 2 : 0
    const blockEndPos = startLine.from + blockStartOffset + block.length

    cmView.dispatch({
      changes: { from: startLine.from, to: endLine.to, insert: replacement },
      selection: { anchor: blockEndPos }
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
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's') {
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

  <EditorToolbar
    collapsed={mode === 'preview' || mode === 'live'}
    {showFrontmatterForm}
    {diagramModalOpen}
    bind:openDropdown
    listItems={LIST_ITEMS}
    layoutItems={LAYOUT_ITEMS}
    referenceItems={REFERENCE_ITEMS}
    alertItems={ALERT_ITEMS}
    codeItems={CODE_ITEMS}
    {uploadingImage}
    {uploadingFile}
    {importingDocx}
    onOpenMeta={() => (showFrontmatterForm = true)}
    onInsertPrefix={insertLinePrefix}
    onWrapSelection={wrapSelection}
    onOpenDiagram={() => (diagramModalOpen = true)}
    onOpenTable={openTableBuilder}
    onImageInputChange={handleImageInputChange}
    onFileInputChange={handleFileInputChange}
    onImportInputChange={handleDocxImportChange}
    onOpenSearch={() => {
      if (!cmView) return
      if (mode === 'preview' || mode === 'live') setMode('split')
      openSearchPanel(cmView)
      cmView.focus()
    }}
  />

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
      <UIScrollArea class="h-full w-full">
        <div bind:this={editorHost} class="min-h-full w-full"></div>
      </UIScrollArea>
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
        class="group/divider relative z-10 -mx-1 flex h-full w-2 shrink-0 cursor-col-resize items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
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
          onOpenMeta={() => (showFrontmatterForm = true)}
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

  <!-- Hidden file inputs for mobile drawer & slash commands -->
  <input
    bind:this={imageInputEl}
    type="file"
    accept="image/png,image/jpeg,image/webp,image/gif"
    class="hidden"
    onchange={handleImageInputChange}
  />
  <input
    bind:this={fileInputEl}
    type="file"
    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.json,.xml,.md,.zip,.rar,.7z,.tar,.gz,.sql,.yaml,.yml,.mp3,.wav,.mp4,.webm"
    class="hidden"
    onchange={handleFileInputChange}
  />
  <input
    bind:this={docxInputEl}
    type="file"
    accept=".docx,.pdf,.xlsx,.xls,.csv,.html,.htm,.md,.txt,.json"
    class="hidden"
    onchange={handleDocxImportChange}
  />

  <!-- Mobile Unified Expandable Bottom Bar (mirrors desktop toolbar) -->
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
        class="flex h-[56dvh] flex-col overflow-hidden border-t border-border/80"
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
          <div class="space-y-3.5">
            <!-- Metadata & Alat -->
            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Metadata &amp; Alat
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    showFrontmatterForm = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideTag class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Meta (Frontmatter)</span>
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
                  <LucideTable class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Tabel</span>
                </button>
                <button
                  type="button"
                  disabled={uploadingImage}
                  onclick={() => {
                    mobileToolsOpen = false
                    imageInputEl?.click()
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted disabled:opacity-50"
                >
                  {#if uploadingImage}
                    <LucideLoaderCircle class="size-3.5 shrink-0 motion-safe:animate-spin" />
                  {:else}
                    <LucideImage class="size-3.5 shrink-0 text-fg-subtle" />
                  {/if}
                  <span>Gambar</span>
                </button>
                <button
                  type="button"
                  disabled={uploadingFile}
                  onclick={() => {
                    mobileToolsOpen = false
                    fileInputEl?.click()
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted disabled:opacity-50"
                >
                  {#if uploadingFile}
                    <LucideLoaderCircle class="size-3.5 shrink-0 motion-safe:animate-spin" />
                  {:else}
                    <LucidePaperclip class="size-3.5 shrink-0 text-fg-subtle" />
                  {/if}
                  <span>File Lampiran</span>
                </button>
                <button
                  type="button"
                  disabled={importingDocx}
                  onclick={() => {
                    mobileToolsOpen = false
                    docxInputEl?.click()
                  }}
                  class="col-span-2 flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted disabled:opacity-50"
                >
                  {#if importingDocx}
                    <LucideLoaderCircle class="size-3.5 shrink-0 motion-safe:animate-spin" />
                  {:else}
                    <LucideUploadCloud class="size-3.5 shrink-0 text-fg-subtle" />
                  {/if}
                  <span>Import Dokumen (DOCX, PDF, XLSX, dll)</span>
                </button>
              </div>
            </div>

            <!-- Alert & Callout -->
            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Alert &amp; Callout
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    customAlertModalOpen = true
                  }}
                  class="col-span-2 flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideLightbulb class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Custom Alert (::alert)</span>
                </button>
                {#each ALERT_ITEMS.filter((item) => item.dot) as item (item.id)}
                  <button
                    type="button"
                    onclick={() =>
                      appendLiveSnippet(
                        `> [${item.hint?.replace(/[[\]]/g, '')}]\n> Tulis pesan di sini.`,
                        item.label
                      )}
                    class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                  >
                    <span class={cn('size-2 shrink-0 rounded-full', item.dot)}></span>
                    <span>{item.label}</span>
                  </button>
                {/each}
              </div>
            </div>

            <!-- Kode -->
            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Kode
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingCodeBlock = null
                    codeBlockModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSquareCode class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Blok Kode</span>
                </button>
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingCodeGroup = null
                    codeGroupModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideLayers class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Code Group Tabs</span>
                </button>
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingDiffBlock = null
                    diffModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideColumns2 class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Diff Kode</span>
                </button>
                <button
                  type="button"
                  onclick={() => appendLiveSnippet('`kode`', 'Kode Inline')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideCode class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Kode Inline</span>
                </button>
              </div>
            </div>

            <!-- Komponen & Layout -->
            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Komponen &amp; Layout
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingTabsBlock = null
                    tabsModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideLayers class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Tabs Konten</span>
                </button>
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingFileTree = null
                    fileTreeModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideLayers class="size-3.5 shrink-0 text-accent-strong" />
                  <span>File Tree</span>
                </button>
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingTodoBlock = null
                    todoModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSquareCheck class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Kartu Todo</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      '::card-group\n\n::card{title="Judul Kartu" icon="book" to="/docs/test/01-pengenalan"}\nDeskripsi singkat `modul`\n::\n\n::',
                      'Kartu Link'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSparkles class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Kartu Link</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      '::steps{level="3"}\n\n### Langkah Pertama\n\nDeskripsi langkah pertama.\n\n### Langkah Kedua\n\nDeskripsi langkah kedua.\n\n::',
                      'Steps'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideList class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Steps</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      '::collapsible{title="Detail Tambahan" open="false"}\n\nTulis konten tersembunyi di sini.\n\n::',
                      'Collapsible'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideChevronDown class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Collapsible</span>
                </button>
              </div>
            </div>

            <!-- Referensi -->
            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Referensi
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingApiBlock = null
                    apiModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideCode class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Endpoint API</span>
                </button>
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    editingFieldGroup = null
                    fieldGroupModalOpen = true
                  }}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideList class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Parameter / Props</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      '::changelog{version="v1.0.0" date="2026-12-25"}\n\n- :badge[FITUR]{color="green"} Deskripsi perubahan.\n\n::',
                      'Changelog'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSparkles class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Changelog</span>
                </button>
                <button
                  type="button"
                  onclick={() => appendLiveSnippet(':badge[BARU]{color="green"}', 'Badge')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideTag class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Badge</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      ':abbr[SSR]{title="Server-Side Rendering"}',
                      'Tooltip Istilah'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSparkles class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Tooltip Istilah</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      'Kalimat referensi[^1]\n\n[^1]: Isi catatan kaki di sini.',
                      'Catatan Kaki'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideQuote class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Catatan Kaki</span>
                </button>
              </div>
            </div>

            <!-- Visual & Formula -->
            <div>
              <p
                class="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Visual &amp; Formula
              </p>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onclick={() => {
                    mobileToolsOpen = false
                    diagramModalOpen = true
                  }}
                  class="col-span-2 flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideGitBranch class="size-3.5 shrink-0 text-accent-strong" />
                  <span>Diagram (Mermaid / DBML)</span>
                </button>
                <button
                  type="button"
                  onclick={() =>
                    appendLiveSnippet(
                      '```excalidraw\n{\n  "type": "excalidraw",\n  "version": 2,\n  "elements": [],\n  "appState": {\n    "viewBackgroundColor": "#ffffff"\n  }\n}\n```',
                      'Excalidraw'
                    )}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucidePenTool class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>Excalidraw</span>
                </button>
                <button
                  type="button"
                  onclick={() => appendLiveSnippet('$$\nE = mc^2\n$$', 'LaTeX Block')}
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg hover:bg-bg-muted"
                >
                  <LucideSigma class="size-3.5 shrink-0 text-fg-subtle" />
                  <span>LaTeX Block</span>
                </button>
              </div>
            </div>

            <!-- Blok Teks Cepat -->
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

{#snippet slashCmdIcon(cmd: SlashCommand)}
  {#if cmd.id === 'bold'}
    <LucideBold class="size-3.5" />
  {:else if cmd.id === 'italic'}
    <LucideItalic class="size-3.5" />
  {:else if cmd.id === 'underline'}
    <LucideUnderline class="size-3.5" />
  {:else if cmd.id === 'strike'}
    <LucideStrikethrough class="size-3.5" />
  {:else if cmd.id === 'subscript'}
    <LucideSubscript class="size-3.5" />
  {:else if cmd.id === 'superscript'}
    <LucideSuperscript class="size-3.5" />
  {:else if cmd.id === 'inline-code'}
    <LucideCode class="size-3.5" />
  {:else if cmd.id === 'link' || cmd.id === 'wikilink'}
    <LucideLink class="size-3.5" />
  {:else if cmd.id === 'list'}
    <LucideList class="size-3.5" />
  {:else if cmd.id === 'task'}
    <LucideSquareCheck class="size-3.5" />
  {:else if cmd.id === 'quote'}
    <LucideQuote class="size-3.5" />
  {:else if cmd.id.startsWith('gh-') || cmd.id.startsWith('alert')}
    <LucideLightbulb class="size-3.5" />
  {:else if cmd.id === 'code'}
    <LucideSquareCode class="size-3.5" />
  {:else if cmd.id === 'code-group'}
    <LucideLayers class="size-3.5" />
  {:else if cmd.id.startsWith('mermaid')}
    <LucideGitBranch class="size-3.5" />
  {:else if cmd.id === 'dbml'}
    <LucideDatabase class="size-3.5" />
  {:else if cmd.id === 'excalidraw'}
    <LucidePenTool class="size-3.5" />
  {:else if cmd.id.startsWith('latex')}
    <LucideSigma class="size-3.5" />
  {:else if cmd.id === 'table'}
    <LucideTable class="size-3.5" />
  {:else if cmd.id === 'upload-image'}
    <LucideImage class="size-3.5" />
  {:else if cmd.id === 'upload-file'}
    <LucidePaperclip class="size-3.5" />
  {:else}
    <LucideHeading2 class="size-3.5" />
  {/if}
{/snippet}

<!-- Slash Command (`/`) Popup -->
{#if slashMenu.open}
  <div
    transition:scale={{ duration: 110, start: 0.96 }}
    role="listbox"
    aria-label="Perintah cepat Slash Command"
    class="fixed z-50 flex max-h-[min(336px,calc(100dvh-16px))] w-72 flex-col overflow-hidden rounded-xl border border-border-strong bg-bg-elevated p-1.5 shadow-2xl"
    style={`left: ${slashMenu.x}px; top: ${slashMenu.y}px;`}
  >
    <div class="relative mb-1.5 flex shrink-0 items-center">
      <LucideSearch class="pointer-events-none absolute left-2 size-3.5 text-fg-subtle" />
      <input
        type="text"
        placeholder="Cari perintah slash..."
        value={slashMenu.query}
        oninput={(e) => {
          slashMenu = {
            ...slashMenu,
            query: (e.currentTarget as HTMLInputElement).value,
            activeIndex: 0
          }
        }}
        onkeydown={(e) => {
          if (e.key === 'Tab') {
            e.preventDefault()
            if (filteredSlashCommands.length > 0) {
              const delta = e.shiftKey ? -1 : 1
              slashMenu = {
                ...slashMenu,
                activeIndex:
                  (slashMenu.activeIndex + delta + filteredSlashCommands.length) %
                  filteredSlashCommands.length
              }
            }
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            if (filteredSlashCommands.length > 0) {
              slashMenu = {
                ...slashMenu,
                activeIndex: (slashMenu.activeIndex + 1) % filteredSlashCommands.length
              }
            }
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            if (filteredSlashCommands.length > 0) {
              slashMenu = {
                ...slashMenu,
                activeIndex:
                  (slashMenu.activeIndex - 1 + filteredSlashCommands.length) %
                  filteredSlashCommands.length
              }
            }
          } else if (e.key === 'Enter') {
            e.preventDefault()
            const picked = filteredSlashCommands[slashMenu.activeIndex]
            if (picked) applySlashCommand(picked)
          } else if (e.key === 'Escape') {
            e.preventDefault()
            closeSlashMenu()
            cmView?.focus()
          }
        }}
        class="h-7 w-full rounded-md border border-border bg-bg pr-2 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
      />
    </div>

    {#if filteredSlashCommands.length === 0}
      <p class="px-2.5 py-3 text-center text-xs text-fg-subtle">Perintah tidak ditemukan</p>
    {:else}
      <UIScrollArea class="min-h-0 flex-1">
        <div class="space-y-0.5">
          {#each filteredSlashCommands as cmd, idx (cmd.id)}
            <button
              type="button"
              role="option"
              aria-selected={slashMenu.activeIndex === idx}
              onclick={() => applySlashCommand(cmd)}
              onmouseenter={() => (slashMenu = { ...slashMenu, activeIndex: idx })}
              {@attach (el) => {
                if (slashMenu.activeIndex === idx) {
                  el.scrollIntoView({ block: 'nearest' })
                }
              }}
              class={cn(
                'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors motion-reduce:transition-none',
                slashMenu.activeIndex === idx
                  ? 'bg-accent-soft text-accent-strong'
                  : 'text-fg hover:bg-bg-muted'
              )}
            >
              <div class="flex min-w-0 items-center gap-2">
                <span class="flex size-4 shrink-0 items-center justify-center opacity-80">
                  {@render slashCmdIcon(cmd)}
                </span>
                <span class="truncate font-medium">{cmd.label}</span>
              </div>
              <span class="shrink-0 font-mono text-[10px] opacity-65">{cmd.hint}</span>
            </button>
          {/each}
        </div>
      </UIScrollArea>
      <div
        class="mt-1 flex shrink-0 items-center justify-between border-t border-border bg-bg-elevated px-2 pt-1.5 pb-0.5 text-[10px] text-fg-subtle"
      >
        <span>↑↓ pilih • Enter jalankan</span>
        <span>Esc tutup</span>
      </div>
    {/if}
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
    <!-- Group 1: Heading H1 - H6 (only selected text becomes the heading) -->
    <p class="px-1.5 pb-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
      Heading (H1 – H6)
    </p>
    <div class="mb-1.5 grid grid-cols-6 gap-1">
      {#each [1, 2, 3, 4, 5, 6] as lvl (lvl)}
        <button
          type="button"
          role="menuitem"
          onclick={() => isolateSelectedBlock(`${'#'.repeat(lvl)} `, '', `Heading ${lvl}`)}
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
        onclick={() => wrapSelection('<u>', '</u>', 'garis bawah')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideUnderline class="size-3.5 text-fg-subtle" />
        <span>Underline</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('~~', '~~', 'coret')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideStrikethrough class="size-3.5 text-fg-subtle" />
        <span>Strike</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('<sub>', '</sub>', 'sub')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideSubscript class="size-3.5 text-fg-subtle" />
        <span>Subscript</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => wrapSelection('<sup>', '</sup>', 'sup')}
        class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideSuperscript class="size-3.5 text-fg-subtle" />
        <span>Superscript</span>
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

    <!-- Group 3: Struktur Blok (only selected text is isolated into the block) -->
    <p class="px-1.5 pb-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
      Struktur Blok
    </p>
    <div class="grid grid-cols-3 gap-0.5">
      <button
        type="button"
        role="menuitem"
        onclick={() => isolateSelectedBlock('- ', '', 'Item daftar')}
        class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideList class="size-3.5 shrink-0 text-fg-subtle" />
        <span>List</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() => isolateSelectedBlock('> ', '', 'Kutipan')}
        class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideQuote class="size-3.5 shrink-0 text-fg-subtle" />
        <span>Quote</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onclick={() =>
          isolateSelectedBlock('::alert{type="tip"}\n', '\n::', 'Tips berguna di sini.')}
        class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-fg hover:bg-bg-muted"
      >
        <LucideLightbulb class="size-3.5 shrink-0 text-fg-subtle" />
        <span>Alert</span>
      </button>
    </div>
  </div>
{/if}

<CodeBlockModal
  open={codeBlockModalOpen}
  initialLang={editingCodeBlock?.lang ?? 'ts'}
  initialFilename={editingCodeBlock?.filename ?? ''}
  initialCode={editingCodeBlock?.code ?? ''}
  isEditing={editingCodeBlock !== null}
  onInsert={(snippet) => {
    if (editingCodeBlock && cmView) {
      cmView.dispatch({
        changes: { from: editingCodeBlock.from, to: editingCodeBlock.to, insert: snippet },
        selection: { anchor: editingCodeBlock.from + snippet.length }
      })
      editingCodeBlock = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    codeBlockModalOpen = false
    editingCodeBlock = null
    cmView?.focus()
  }}
/>

<CodeGroupModal
  open={codeGroupModalOpen}
  initialTabs={editingCodeGroup?.tabs ?? null}
  isEditing={editingCodeGroup !== null}
  onInsert={(snippet) => {
    if (editingCodeGroup && cmView) {
      cmView.dispatch({
        changes: { from: editingCodeGroup.from, to: editingCodeGroup.to, insert: snippet },
        selection: { anchor: editingCodeGroup.from + snippet.length }
      })
      editingCodeGroup = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    codeGroupModalOpen = false
    editingCodeGroup = null
    cmView?.focus()
  }}
/>

<DiffModal
  open={diffModalOpen}
  initialTitle={editingDiffBlock?.title ?? 'config.ts'}
  initialBefore={editingDiffBlock?.before ?? 'const port = 3000\nconst host = "localhost"'}
  initialAfter={editingDiffBlock?.after ?? 'const port = 3479\nconst host = "localhost"'}
  isEditing={editingDiffBlock !== null}
  onInsert={(snippet) => {
    if (editingDiffBlock && cmView) {
      cmView.dispatch({
        changes: { from: editingDiffBlock.from, to: editingDiffBlock.to, insert: snippet },
        selection: { anchor: editingDiffBlock.from + snippet.length }
      })
      editingDiffBlock = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    diffModalOpen = false
    editingDiffBlock = null
    cmView?.focus()
  }}
/>

<FileTreeModal
  open={fileTreeModalOpen}
  initialTitle={editingFileTree?.title ?? 'File Tree'}
  initialNodes={editingFileTree?.nodes ?? null}
  isEditing={editingFileTree !== null}
  onInsert={(snippet) => {
    if (editingFileTree && cmView) {
      cmView.dispatch({
        changes: { from: editingFileTree.from, to: editingFileTree.to, insert: snippet },
        selection: { anchor: editingFileTree.from + snippet.length }
      })
      editingFileTree = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    fileTreeModalOpen = false
    editingFileTree = null
    cmView?.focus()
  }}
/>

<ApiEndpointModal
  open={apiModalOpen}
  initialMethod={editingApiBlock?.method ?? 'GET'}
  initialPath={editingApiBlock?.path ?? '/api/v1/items'}
  initialBody={editingApiBlock?.body ?? 'Mengambil daftar item.'}
  isEditing={editingApiBlock !== null}
  onInsert={(snippet) => {
    if (editingApiBlock && cmView) {
      cmView.dispatch({
        changes: { from: editingApiBlock.from, to: editingApiBlock.to, insert: snippet },
        selection: { anchor: editingApiBlock.from + snippet.length }
      })
      editingApiBlock = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    apiModalOpen = false
    editingApiBlock = null
    cmView?.focus()
  }}
/>

<FieldGroupModal
  open={fieldGroupModalOpen}
  initialFields={editingFieldGroup?.fields ?? null}
  isEditing={editingFieldGroup !== null}
  onInsert={(snippet) => {
    if (editingFieldGroup && cmView) {
      cmView.dispatch({
        changes: { from: editingFieldGroup.from, to: editingFieldGroup.to, insert: snippet },
        selection: { anchor: editingFieldGroup.from + snippet.length }
      })
      editingFieldGroup = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    fieldGroupModalOpen = false
    editingFieldGroup = null
    cmView?.focus()
  }}
/>

<TodoModal
  open={todoModalOpen}
  initialTitle={editingTodoBlock?.title ?? 'Daftar Tugas'}
  initialItems={editingTodoBlock?.items ?? null}
  isEditing={editingTodoBlock !== null}
  onInsert={(snippet) => {
    if (editingTodoBlock && cmView) {
      cmView.dispatch({
        changes: { from: editingTodoBlock.from, to: editingTodoBlock.to, insert: snippet },
        selection: { anchor: editingTodoBlock.from + snippet.length }
      })
      editingTodoBlock = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    todoModalOpen = false
    editingTodoBlock = null
    cmView?.focus()
  }}
/>

<TabsModal
  open={tabsModalOpen}
  initialTabs={editingTabsBlock?.tabs ?? null}
  isEditing={editingTabsBlock !== null}
  onInsert={(snippet) => {
    if (editingTabsBlock && cmView) {
      cmView.dispatch({
        changes: { from: editingTabsBlock.from, to: editingTabsBlock.to, insert: snippet },
        selection: { anchor: editingTabsBlock.from + snippet.length }
      })
      editingTabsBlock = null
      cmView.focus()
    } else {
      stageSnippet(snippet)
    }
  }}
  onClose={() => {
    tabsModalOpen = false
    editingTabsBlock = null
    cmView?.focus()
  }}
/>

<CustomAlertModal
  open={customAlertModalOpen}
  onInsert={(snippet) => stageSnippet(snippet)}
  onClose={() => {
    customAlertModalOpen = false
    cmView?.focus()
  }}
/>

<DiagramPickerModal
  open={diagramModalOpen}
  templates={DIAGRAM_PICKER_ITEMS}
  onSelect={(tpl) => stageSnippet(tpl.snippet)}
  onClose={() => {
    diagramModalOpen = false
    cmView?.focus()
  }}
/>

{#if showFrontmatterForm}
  <div
    transition:fade={{ duration: 150 }}
    role="dialog"
    aria-modal="true"
    aria-label="Metadata & Frontmatter Dokumen"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2.5 backdrop-blur-xs sm:p-4"
    onclick={(e) => {
      if (e.target === e.currentTarget) showFrontmatterForm = false
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') showFrontmatterForm = false
    }}
  >
    <div
      transition:scale={{ duration: 160, start: 0.96 }}
      class="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-4 shadow-2xl sm:p-5"
    >
      <div class="mb-4 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div
            class="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideTag class="size-4" />
          </div>
          <div>
            <h3 class="text-sm font-semibold text-fg">Metadata Dokumen</h3>
            <p class="text-[11px] text-fg-subtle">Ubah frontmatter YAML secara langsung</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal metadata"
          onclick={() => (showFrontmatterForm = false)}
          class="cursor-pointer rounded-md p-1 text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <div class="space-y-3">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <label class="flex flex-col gap-1 sm:col-span-3">
            <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
              Judul
            </span>
            <input
              type="text"
              value={frontmatterFields.title}
              oninput={(e) =>
                patchFrontmatter({ title: (e.currentTarget as HTMLInputElement).value })}
              class="h-9 rounded-lg border border-border bg-bg px-3 text-xs text-fg focus:border-accent-strong focus:outline-none"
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
                patchFrontmatter({
                  order: Number((e.currentTarget as HTMLInputElement).value) || 0
                })}
              class="h-9 rounded-lg border border-border bg-bg px-2 text-center font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
            />
          </label>
        </div>

        <label class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
            Deskripsi
          </span>
          <textarea
            rows="2"
            value={frontmatterFields.description}
            oninput={(e) =>
              patchFrontmatter({ description: (e.currentTarget as HTMLTextAreaElement).value })}
            class="resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg focus:border-accent-strong focus:outline-none"
          ></textarea>
        </label>

        <div class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
            Tags
          </span>
          <div
            class="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-border bg-bg px-2.5 py-1.5"
          >
            {#each frontmatterFields.tags as tag (tag)}
              <span
                class="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-strong"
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
              placeholder="Ketik tag lalu Enter..."
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault()
                  addFrontmatterTag()
                }
              }}
              class="h-6 min-w-24 flex-1 border-0 bg-transparent text-xs text-fg focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div class="mt-4 flex justify-end border-t border-border pt-3">
        <UIButton variant="primary" size="sm" onclick={() => (showFrontmatterForm = false)}>
          Selesai
        </UIButton>
      </div>
    </div>
  </div>
{/if}

{#if snippetModalOpen}
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Kelola snippet kustom"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    onclick={(e) => {
      if (e.target === e.currentTarget) snippetModalOpen = false
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') snippetModalOpen = false
    }}
  >
    <div
      class="w-full max-w-md overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-4 shadow-2xl"
    >
      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-sm font-semibold text-fg">Snippet Kustom (/)</h3>
        <button
          type="button"
          aria-label="Tutup modal snippet"
          onclick={() => (snippetModalOpen = false)}
          class="cursor-pointer rounded-md p-1 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <div class="space-y-2.5">
        <div class="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Nama snippet"
            bind:value={newSnippetLabel}
            class="h-8 rounded-lg border border-border bg-bg px-2.5 text-xs text-fg focus:border-accent-strong focus:outline-none"
          />
          <input
            type="text"
            placeholder="Hint (opsional)"
            bind:value={newSnippetHint}
            class="h-8 rounded-lg border border-border bg-bg px-2.5 text-xs text-fg focus:border-accent-strong focus:outline-none"
          />
        </div>
        <textarea
          rows="4"
          placeholder="Isi blok Markdown yang sering dipakai..."
          bind:value={newSnippetContent}
          class="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
        ></textarea>
        <div class="flex justify-end gap-2">
          <UIButton variant="outline" size="sm" onclick={() => (snippetModalOpen = false)}>
            Tutup
          </UIButton>
          <UIButton variant="primary" size="sm" onclick={saveNewSnippet}>Simpan Snippet</UIButton>
        </div>
      </div>

      {#if snippetsStore.items.length > 0}
        <div class="mt-4 border-t border-border pt-3">
          <p class="mb-2 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
            Snippet Tersimpan ({snippetsStore.items.length})
          </p>
          <UIScrollArea class="max-h-36">
            <div class="space-y-1">
              {#each snippetsStore.items as s (s.id)}
                <div
                  class="flex items-center justify-between gap-2 rounded-lg border border-border bg-bg px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onclick={() => {
                      stageSnippet(s.content)
                      snippetModalOpen = false
                    }}
                    class="min-w-0 flex-1 cursor-pointer truncate text-left font-medium text-fg hover:text-accent-strong"
                  >
                    {s.label}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus snippet ${s.label}`}
                    onclick={() => snippetsStore.remove(s.id)}
                    class="cursor-pointer rounded p-0.5 text-fg-subtle hover:text-rose-500"
                  >
                    <LucideX class="size-3.5" />
                  </button>
                </div>
              {/each}
            </div>
          </UIScrollArea>
        </div>
      {/if}
    </div>
  </div>
{/if}
