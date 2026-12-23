import type { ApiResponse } from '$lib/types/api-response'
import type { DocCollection, DocDocument, DocListItem, DocNode } from '$lib/types/docs'
import type {
  CreateCollectionInput,
  CreateDocInput,
  RenameCollectionInput
} from '$lib/validations/docs'

function encodeSlugPath(slug: string): string {
  return slug
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

export async function apiGetDocTree(
  customFetch: typeof fetch = fetch
): Promise<ApiResponse<DocNode[]>> {
  const res = await customFetch('/api/docs', {
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiCreateDoc(
  payload: CreateDocInput
): Promise<ApiResponse<DocDocument | { errors?: Record<string, string> }>> {
  const res = await fetch('/api/docs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiUpdateDoc(
  slug: string,
  content: string
): Promise<ApiResponse<DocDocument | { errors?: Record<string, string> }>> {
  const res = await fetch(`/api/docs/${encodeSlugPath(slug)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiDeleteDoc(slug: string): Promise<ApiResponse<null>> {
  const res = await fetch(`/api/docs/${encodeSlugPath(slug)}`, {
    method: 'DELETE',
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiSearchDocs(
  query: string,
  signal?: AbortSignal
): Promise<ApiResponse<DocListItem[]>> {
  const res = await fetch(`/api/docs/search?q=${encodeURIComponent(query)}`, {
    signal: signal ?? AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiUploadImage(
  file: File
): Promise<ApiResponse<{ url: string; filename: string } | null>> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
    signal: AbortSignal.timeout(15000)
  })
  return res.json()
}

export async function apiUploadFile(file: File): Promise<
  ApiResponse<{
    url: string
    filename: string
    name: string
    size: string
    ext: string
    date: string
  } | null>
> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch('/api/upload-file', {
    method: 'POST',
    body: formData,
    signal: AbortSignal.timeout(30000)
  })
  return res.json()
}

export async function apiCreateCollection(
  payload: CreateCollectionInput
): Promise<ApiResponse<DocCollection | { errors?: Record<string, string> }>> {
  const res = await fetch('/api/collections', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiRenameCollection(
  oldId: string,
  payload: RenameCollectionInput
): Promise<ApiResponse<DocCollection | { errors?: Record<string, string> }>> {
  const res = await fetch(`/api/collections/${encodeURIComponent(oldId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiDeleteCollection(id: string): Promise<ApiResponse<null>> {
  const res = await fetch(`/api/collections/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiMoveDoc(payload: {
  oldSlug: string
  newSlug: string
  order?: number
}): Promise<ApiResponse<{ slug: string; title: string; order: number } | null>> {
  const res = await fetch('/api/docs/move', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  })
  return res.json()
}

export async function apiFetchFileBlob(url: string, signal?: AbortSignal): Promise<Blob> {
  const sep = url.includes('?') ? '&' : '?'
  const res = await fetch(`${url}${sep}inline=1`, {
    signal: signal ?? AbortSignal.timeout(20000)
  })
  if (!res.ok) {
    throw new Error(`Gagal memuat file (${res.status})`)
  }
  return res.blob()
}
