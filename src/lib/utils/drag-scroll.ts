/**
 * Enables mouse drag-to-scroll and dynamic `is-scrollable` state
 * for horizontally overflowing markdown table wrappers (`.doc-table-wrap`).
 */
export function attachTableDragScroll(container: HTMLElement): () => void {
  const wraps = Array.from(
    container.querySelectorAll<HTMLElement>('.doc-table-wrap, pre, .doc-filetree-body')
  )
  if (wraps.length === 0) return () => {}

  const cleanups: Array<() => void> = []

  const updateScrollable = (el: HTMLElement) => {
    const isScrollable = el.scrollWidth > el.clientWidth + 1
    el.classList.toggle('is-scrollable', isScrollable)
  }

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver((entries) => {
          for (const entry of entries) {
            updateScrollable(entry.target as HTMLElement)
          }
        })
      : null

  for (const el of wraps) {
    const isFileTree = el.classList.contains('doc-filetree-body')
    updateScrollable(el)
    resizeObserver?.observe(el)

    let isPointerDown = false
    let hasDragged = false
    let startX = 0
    let startScrollLeft = 0

    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== 0) return
      if (el.scrollWidth <= el.clientWidth + 1) return
      const target = event.target as HTMLElement | null
      if (target?.closest('a, button, input, select, textarea')) return
      if (!el.matches('pre') && !isFileTree && target?.closest('code')) return

      isPointerDown = true
      hasDragged = false
      startX = event.clientX
      startScrollLeft = el.scrollLeft
      el.classList.add('is-dragging')
    }

    const onDragStart = (event: DragEvent) => {
      if (isPointerDown) event.preventDefault()
    }

    const onMouseMove = (event: MouseEvent) => {
      if (!isPointerDown) return
      if ((event.buttons & 1) === 0) {
        onMouseUp()
        return
      }
      const dx = event.clientX - startX
      if (Math.abs(dx) > 3) {
        hasDragged = true
      }
      if (hasDragged) {
        event.preventDefault()
        el.scrollLeft = startScrollLeft - dx
      }
    }

    const onMouseUp = () => {
      if (!isPointerDown) return
      isPointerDown = false
      el.classList.remove('is-dragging')
    }

    const onClickCapture = (event: MouseEvent) => {
      if (hasDragged) {
        event.preventDefault()
        event.stopPropagation()
        hasDragged = false
      }
    }

    el.addEventListener('mousedown', onMouseDown)
    el.addEventListener('dragstart', onDragStart)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('blur', onMouseUp)
    window.addEventListener('pointercancel', onMouseUp)
    el.addEventListener('click', onClickCapture, true)

    cleanups.push(() => {
      el.removeEventListener('mousedown', onMouseDown)
      el.removeEventListener('dragstart', onDragStart)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('blur', onMouseUp)
      window.removeEventListener('pointercancel', onMouseUp)
      el.removeEventListener('click', onClickCapture, true)
    })
  }

  return () => {
    resizeObserver?.disconnect()
    for (const fn of cleanups) fn()
  }
}
