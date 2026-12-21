import type React from 'react'

const INDENT = '  '

/** True when `pos` sits inside an unclosed ``` fenced code block. */
export const isInsideCodeBlock = (value: string, pos: number) => {
  const fences = value.slice(0, pos).match(/```/g)
  return (fences?.length ?? 0) % 2 === 1
}

/** Auto-sizes a textarea to fit its lines up to `maxHeight` px so multi-line code isn't cramped. */
export const resizeTextarea = (el: HTMLTextAreaElement | null, maxHeight = 320) => {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`
}

type KeyEditResult = { next: string; selectionStart: number; selectionEnd: number }

const indentLines = (value: string, start: number, end: number, outdent: boolean): KeyEditResult => {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const blockEnd = end > start && value[end - 1] === '\n' ? end - 1 : end
  const lineEndIdx = value.indexOf('\n', blockEnd)
  const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx

  // Single caret without selection on normal Tab: just insert 2 spaces at cursor.
  if (!outdent && start === end) {
    const next = `${value.slice(0, start)}${INDENT}${value.slice(end)}`
    return { next, selectionStart: start + INDENT.length, selectionEnd: start + INDENT.length }
  }

  const lines = value.slice(lineStart, lineEnd).split('\n')
  let firstDelta = 0
  let totalDelta = 0
  const updated = lines.map((line, i) => {
    if (!outdent) {
      if (i === 0) firstDelta = INDENT.length
      totalDelta += INDENT.length
      return `${INDENT}${line}`
    }
    const removed = line.startsWith(INDENT) ? INDENT.length : line.startsWith(' ') || line.startsWith('\t') ? 1 : 0
    if (i === 0) firstDelta = -removed
    totalDelta -= removed
    return line.slice(removed)
  })

  const next = `${value.slice(0, lineStart)}${updated.join('\n')}${value.slice(lineEnd)}`
  const selectionStart = Math.max(lineStart, start + firstDelta)
  const selectionEnd = Math.max(selectionStart, end + totalDelta)
  return { next, selectionStart, selectionEnd }
}

const continueCodeIndent = (value: string, start: number, end: number): KeyEditResult => {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const currentLine = value.slice(lineStart, start)
  const leading = /^[\t ]*/.exec(currentLine)?.[0] ?? ''
  const trimmed = currentLine.trimEnd()
  const extra = /[{:([]$/.test(trimmed) ? INDENT : ''
  const inserted = `\n${leading}${extra}`
  const next = `${value.slice(0, start)}${inserted}${value.slice(end)}`
  const caret = start + inserted.length
  return { next, selectionStart: caret, selectionEnd: caret }
}

/**
 * Keyboard handler for note editors:
 * - Cmd/Ctrl + Enter submits
 * - Inside ``` code blocks: Tab indents, Shift+Tab outdents, Enter preserves indentation
 */
export const handleEditorKeyDown = (
  e: React.KeyboardEvent<HTMLTextAreaElement>,
  value: string,
  maxLength: number,
  onApply: (result: KeyEditResult) => void,
  onSubmit?: () => void,
) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && onSubmit) {
    e.preventDefault()
    onSubmit()
    return
  }

  const el = e.currentTarget
  const { selectionStart: start, selectionEnd: end } = el
  if (!isInsideCodeBlock(value, start)) return

  if (e.key === 'Tab') {
    e.preventDefault()
    const result = indentLines(value, start, end, e.shiftKey)
    if (result.next.length <= maxLength) onApply(result)
    return
  }

  if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
    e.preventDefault()
    const result = continueCodeIndent(value, start, end)
    if (result.next.length <= maxLength) onApply(result)
  }
}
