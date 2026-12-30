import { Type, type Static } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'

const SLUG_PATTERN = '^[a-z0-9][a-z0-9/-]*[a-z0-9]$|^[a-z0-9]$'

export const CreateDocSchema = Type.Object({
  slug: Type.String({
    minLength: 1,
    maxLength: 120,
    pattern: SLUG_PATTERN,
    description: 'Slug hanya boleh huruf kecil, angka, tanda hubung (-), dan garis miring (/).'
  }),
  title: Type.String({
    minLength: 1,
    maxLength: 120,
    description: 'Judul wajib diisi (1–120 karakter).'
  }),
  description: Type.Optional(
    Type.String({
      maxLength: 300,
      description: 'Deskripsi maksimal 300 karakter.'
    })
  ),
  order: Type.Optional(
    Type.Number({
      minimum: 0,
      maximum: 9999
    })
  ),
  content: Type.Optional(Type.String())
})

export const UpdateDocSchema = Type.Object({
  content: Type.String({
    minLength: 1,
    description: 'Konten dokumen tidak boleh kosong.'
  })
})

export type CreateDocInput = Static<typeof CreateDocSchema>
export type UpdateDocInput = Static<typeof UpdateDocSchema>

export interface ValidationResult<T> {
  valid: boolean
  data?: T
  errors: Record<string, string>
}

export function validateCreateDoc(input: unknown): ValidationResult<CreateDocInput> {
  const errors: Record<string, string> = {}

  if (!Value.Check(CreateDocSchema, input)) {
    for (const err of Value.Errors(CreateDocSchema, input)) {
      const key = err.path.replace(/^\//, '') || 'form'
      if (key === 'slug') {
        errors.slug =
          'Slug wajib huruf kecil, angka, tanda hubung (-), atau garis miring (/), tanpa spasi atau titik ganda.'
      } else if (key === 'title') {
        errors.title = 'Judul wajib diisi (1–120 karakter).'
      } else if (key === 'description') {
        errors.description = 'Deskripsi maksimal 300 karakter.'
      } else if (key === 'order') {
        errors.order = 'Urutan harus berupa angka 0–9999.'
      } else {
        errors[key] = err.message
      }
    }
    return { valid: false, errors }
  }

  if (input.slug.includes('..') || input.slug.includes('//')) {
    errors.slug = 'Slug tidak boleh mengandung ".." atau "//".'
    return { valid: false, errors }
  }

  return { valid: true, data: input, errors }
}

export function validateUpdateDoc(input: unknown): ValidationResult<UpdateDocInput> {
  const errors: Record<string, string> = {}

  if (!Value.Check(UpdateDocSchema, input)) {
    for (const err of Value.Errors(UpdateDocSchema, input)) {
      const key = err.path.replace(/^\//, '') || 'content'
      errors[key] = key === 'content' ? 'Konten dokumen tidak boleh kosong.' : err.message
    }
    return { valid: false, errors }
  }

  return { valid: true, data: input, errors }
}

const COLLECTION_ID_PATTERN = '^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$'
const COLLECTION_ICON_PATTERN = '^(?:(?:lucide|devicon):[a-z0-9-]+)?$'
const COLLECTION_COLOR_PATTERN = '^(?:#[0-9a-fA-F]{6})?$'

export const CreateCollectionSchema = Type.Object({
  id: Type.String({
    minLength: 1,
    maxLength: 60,
    pattern: COLLECTION_ID_PATTERN
  }),
  title: Type.String({
    minLength: 1,
    maxLength: 120
  }),
  description: Type.Optional(Type.String({ maxLength: 300 })),
  icon: Type.Optional(Type.String({ maxLength: 80, pattern: COLLECTION_ICON_PATTERN })),
  color: Type.Optional(Type.String({ maxLength: 7, pattern: COLLECTION_COLOR_PATTERN }))
})

export const RenameCollectionSchema = Type.Object({
  newId: Type.String({
    minLength: 1,
    maxLength: 60,
    pattern: COLLECTION_ID_PATTERN
  }),
  title: Type.String({
    minLength: 1,
    maxLength: 120
  }),
  description: Type.Optional(Type.String({ maxLength: 300 })),
  icon: Type.Optional(Type.String({ maxLength: 80, pattern: COLLECTION_ICON_PATTERN })),
  color: Type.Optional(Type.String({ maxLength: 7, pattern: COLLECTION_COLOR_PATTERN }))
})

export type CreateCollectionInput = Static<typeof CreateCollectionSchema>
export type RenameCollectionInput = Static<typeof RenameCollectionSchema>

export function validateCreateCollection(input: unknown): ValidationResult<CreateCollectionInput> {
  const errors: Record<string, string> = {}
  if (!Value.Check(CreateCollectionSchema, input)) {
    for (const err of Value.Errors(CreateCollectionSchema, input)) {
      const key = err.path.replace(/^\//, '') || 'form'
      if (key === 'id') {
        errors.id = 'ID folder hanya boleh huruf kecil, angka, dan tanda hubung (-).'
      } else if (key === 'title') {
        errors.title = 'Judul koleksi wajib diisi (1–120 karakter).'
      } else if (key === 'description') {
        errors.description = 'Deskripsi maksimal 300 karakter.'
      } else {
        errors[key] = err.message
      }
    }
    return { valid: false, errors }
  }
  return { valid: true, data: input, errors }
}

export function validateRenameCollection(input: unknown): ValidationResult<RenameCollectionInput> {
  const errors: Record<string, string> = {}
  if (!Value.Check(RenameCollectionSchema, input)) {
    for (const err of Value.Errors(RenameCollectionSchema, input)) {
      const key = err.path.replace(/^\//, '') || 'form'
      if (key === 'newId') {
        errors.newId = 'ID folder hanya boleh huruf kecil, angka, dan tanda hubung (-).'
      } else if (key === 'title') {
        errors.title = 'Judul koleksi wajib diisi (1–120 karakter).'
      } else if (key === 'description') {
        errors.description = 'Deskripsi maksimal 300 karakter.'
      } else {
        errors[key] = err.message
      }
    }
    return { valid: false, errors }
  }
  return { valid: true, data: input, errors }
}
