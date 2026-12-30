import fs from 'node:fs'
import path from 'node:path'

function resolveDataDirs() {
  const cwd = process.cwd()
  const envDir = process.env.DOCVELT_DATA_DIR?.trim()
  if (envDir) {
    const base = path.resolve(cwd, envDir)
    return {
      contentDir: path.join(base, 'content'),
      filesDir: path.join(base, 'files'),
      imagesDir: path.join(base, 'images')
    }
  }

  // Local dev: automatically use sibling ../md-docs when present (matches docker-compose.yml)
  const siblingDataDir = path.resolve(cwd, '..', 'md-docs')
  if (fs.existsSync(path.join(siblingDataDir, 'content'))) {
    return {
      contentDir: path.join(siblingDataDir, 'content'),
      filesDir: path.join(siblingDataDir, 'files'),
      imagesDir: path.join(siblingDataDir, 'images')
    }
  }

  // Default / Docker container paths
  return {
    contentDir: path.resolve(cwd, 'content'),
    filesDir: path.resolve(cwd, 'static', 'files'),
    imagesDir: path.resolve(cwd, 'static', 'images')
  }
}

const dirs = resolveDataDirs()

export const CONTENT_DIR = dirs.contentDir
export const FILES_DIR = dirs.filesDir
export const IMAGES_DIR = dirs.imagesDir
