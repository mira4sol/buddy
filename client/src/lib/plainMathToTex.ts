/**
 * Converts everyday plain-text math (e.g. "(a + b) / 2", "sqrt(b^2 - 4ac)", "x <= y")
 * into KaTeX TeX. If the input already contains LaTeX commands (`\...`), returns it as-is.
 */

const findMatchingClose = (str: string, openIdx: number): number => {
  let depth = 0
  for (let i = openIdx; i < str.length; i += 1) {
    if (str[i] === '(') depth += 1
    else if (str[i] === ')') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return -1
}

const findMatchingOpen = (str: string, closeIdx: number): number => {
  let depth = 0
  for (let i = closeIdx; i >= 0; i -= 1) {
    if (str[i] === ')') depth += 1
    else if (str[i] === '(') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return -1
}

const replaceSqrt = (input: string): string => {
  let out = input
  let safety = 0
  while (safety < 20) {
    const match = /\bsqrt\s*\(/.exec(out)
    if (!match) break
    const openIdx = match.index + match[0].length - 1
    const closeIdx = findMatchingClose(out, openIdx)
    if (closeIdx === -1) break
    const inner = replaceSqrt(out.slice(openIdx + 1, closeIdx))
    out = `${out.slice(0, match.index)}\\sqrt{${inner}}${out.slice(closeIdx + 1)}`
    safety += 1
  }
  return out
}

const stripOuterParens = (s: string) => {
  const t = s.trim()
  if (t.startsWith('(') && t.endsWith(')') && findMatchingClose(t, 0) === t.length - 1) {
    return t.slice(1, -1).trim()
  }
  return t
}

/** Finds the operand immediately to the left of a `/` operator. */
const leftOperandStart = (str: string, slashIdx: number): number => {
  let i = slashIdx - 1
  while (i >= 0 && str[i] === ' ') i -= 1
  if (i < 0) return slashIdx
  if (str[i] === ')') {
    const open = findMatchingOpen(str, i)
    if (open !== -1) {
      // Include a preceding function name like `P(A)` or `sin(x)`
      let fnStart = open
      while (fnStart > 0 && /[A-Za-z0-9_\\]/.test(str[fnStart - 1])) fnStart -= 1
      return fnStart
    }
  }
  if (str[i] === '}') {
    let depth = 0
    while (i >= 0) {
      if (str[i] === '}') depth += 1
      else if (str[i] === '{') {
        depth -= 1
        if (depth === 0) break
      }
      i -= 1
    }
    while (i > 0 && /[A-Za-z0-9_^\\]/.test(str[i - 1])) i -= 1
    return i
  }
  while (i >= 0 && /[A-Za-z0-9_.^]/.test(str[i])) i -= 1
  return i + 1
}

/** Finds the operand immediately to the right of a `/` operator. */
const rightOperandEnd = (str: string, slashIdx: number): number => {
  let i = slashIdx + 1
  while (i < str.length && str[i] === ' ') i += 1
  if (i >= str.length) return slashIdx + 1
  if (str[i] === '(') {
    const close = findMatchingClose(str, i)
    if (close !== -1) return close + 1
  }
  // Support `sqrt{...}` or `\command{...}` or `P(B)`
  while (i < str.length && /[A-Za-z0-9_.^\\]/.test(str[i])) i += 1
  if (i < str.length && str[i] === '(') {
    const close = findMatchingClose(str, i)
    if (close !== -1) return close + 1
  }
  if (i < str.length && str[i] === '{') {
    let depth = 0
    while (i < str.length) {
      if (str[i] === '{') depth += 1
      else if (str[i] === '}') {
        depth -= 1
        if (depth === 0) return i + 1
      }
      i += 1
    }
  }
  return i
}

const replaceFractions = (input: string): string => {
  let out = input
  let safety = 0
  while (safety < 20) {
    const slashIdx = out.indexOf('/')
    if (slashIdx === -1) break
    const leftStart = leftOperandStart(out, slashIdx)
    const rightEnd = rightOperandEnd(out, slashIdx)
    const num = stripOuterParens(out.slice(leftStart, slashIdx))
    const den = stripOuterParens(out.slice(slashIdx + 1, rightEnd))
    if (!num || !den) break
    out = `${out.slice(0, leftStart)}\\frac{${num}}{${den}}${out.slice(rightEnd)}`
    safety += 1
  }
  return out
}

const replaceScripts = (input: string): string => {
  // Parenthesized exponents/subscripts: `x^(n+1)` -> `x^{n+1}`, `a_(i+1)` -> `a_{i+1}`
  let out = input
  let safety = 0
  while (safety < 30) {
    const match = /([_^])\s*\(/.exec(out)
    if (!match) break
    const openIdx = match.index + match[0].length - 1
    const closeIdx = findMatchingClose(out, openIdx)
    if (closeIdx === -1) break
    const inner = out.slice(openIdx + 1, closeIdx)
    out = `${out.slice(0, match.index)}${match[1]}{${inner}}${out.slice(closeIdx + 1)}`
    safety += 1
  }
  // Multi-character exponents/subscripts: `x^2n` -> `x^{2n}`
  return out.replace(/([_^])([A-Za-z0-9]{2,})/g, '$1{$2}')
}

const replaceMatrices = (input: string): string =>
  input.replace(/\[\[\s*([\s\S]*?)\s*\]\]/g, (_full, body: string) => {
    const rows = body
      .split(/\]\s*,\s*\[/)
      .map((row) =>
        row
          .split(',')
          .map((cell) => cell.trim())
          .join(' & '),
      )
      .join(' \\\\ ')
    return `\\begin{pmatrix} ${rows} \\end{pmatrix}`
  })

const WORD_MAP: Record<string, string> = {
  alpha: '\\alpha',
  beta: '\\beta',
  gamma: '\\gamma',
  delta: '\\delta',
  theta: '\\theta',
  lambda: '\\lambda',
  mu: '\\mu',
  pi: '\\pi',
  sigma: '\\sigma',
  omega: '\\omega',
  inf: '\\infty',
  infinity: '\\infty',
  sum: '\\sum',
  int: '\\int',
  log: '\\log',
  ln: '\\ln',
  sin: '\\sin',
  cos: '\\cos',
  tan: '\\tan',
  lim: '\\lim',
}

export const plainMathToTex = (raw: string): string => {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  // Power users typing raw LaTeX keep full control.
  if (trimmed.includes('\\')) return trimmed

  let out = replaceSqrt(trimmed)
  out = replaceScripts(out)
  out = replaceFractions(out)
  out = out
    .replace(/<=/g, ' \\leq ')
    .replace(/>=/g, ' \\geq ')
    .replace(/!=/g, ' \\neq ')
    .replace(/\+-/g, ' \\pm ')
    .replace(/=>/g, ' \\Rightarrow ')
    .replace(/->/g, ' \\to ')
    .replace(/(\S)\s*\*\s*(\S)/g, '$1 \\cdot $2')

  out = out.replace(/(?<![A-Za-z\\])([a-zA-Z]+)(?![A-Za-z])/g, (word) => WORD_MAP[word] ?? word)
  out = replaceMatrices(out)
  return out.replace(/\s{2,}/g, ' ').trim()
}
