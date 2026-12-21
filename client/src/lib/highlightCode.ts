export type CodeTokenKind = 'plain' | 'comment' | 'string' | 'number' | 'keyword' | 'builtin' | 'fn' | 'type' | 'operator'

export type CodeToken = {
  kind: CodeTokenKind
  text: string
}

const SQL_KEYWORDS = new Set([
  'select', 'from', 'where', 'join', 'left', 'right', 'inner', 'outer', 'on', 'group', 'order',
  'by', 'having', 'limit', 'offset', 'insert', 'into', 'values', 'update', 'set', 'delete',
  'create', 'table', 'alter', 'drop', 'index', 'primary', 'key', 'distinct', 'union', 'all',
  'and', 'or', 'not', 'in', 'is', 'as', 'null', 'desc', 'asc',
])

const KEYWORDS = new Set([
  // Python
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is',
  'import', 'from', 'as', 'class', 'pass', 'break', 'continue', 'try', 'except', 'finally',
  'raise', 'with', 'yield', 'lambda', 'global', 'nonlocal', 'assert', 'del', 'match', 'case',
  // JS / TS / Java / C / C++
  'const', 'let', 'var', 'function', 'async', 'await', 'new', 'typeof', 'instanceof', 'void',
  'export', 'default', 'extends', 'implements', 'interface', 'type', 'enum', 'namespace',
  'public', 'private', 'protected', 'static', 'readonly', 'abstract', 'final', 'override',
  'switch', 'do', 'throw', 'catch', 'struct', 'typedef', 'sizeof', 'include', 'define',
  'int', 'float', 'double', 'char', 'bool', 'boolean', 'long', 'short', 'unsigned', 'auto',
  ...SQL_KEYWORDS,
])

const BUILTINS = new Set([
  'True', 'False', 'None', 'true', 'false', 'null', 'undefined', 'NaN', 'Infinity',
  'self', 'cls', 'this', 'super', 'print', 'len', 'range', 'input', 'str', 'list',
  'dict', 'tuple', 'open', 'enumerate', 'zip', 'map', 'filter', 'sorted', 'sum', 'min', 'max',
  'console', 'Math', 'JSON', 'Object', 'Array', 'Promise', 'Number', 'String', 'Boolean', 'Map', 'Set',
])

// Single-pass tokenizer: comments, strings, decorators, numbers, identifiers, operators.
const TOKEN_RE =
  /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|--[ \t][^\n]*)|(@[A-Za-z_]\w*)|(\b(?:0[xXbBoO][\da-fA-F_]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|(\b[A-Za-z_]\w*\b)|(=>|->|===|!==|==|!=|<=|>=|\*\*|&&|\|\||[=+\-*/%<>!&|^~?:])/g

const isSqlLang = (lang: string) => /^(sql|postgres|postgresql|mysql|sqlite)$/i.test(lang.trim())

/**
 * Zero-dependency O(n) syntax highlighter for student snippets (Python, JS/TS, C/Java, SQL, Bash).
 * Works automatically even when the author omits a language tag on ``` fences.
 */
export const tokenizeCode = (code: string, lang = ''): Array<CodeToken> => {
  const tokens: Array<CodeToken> = []
  const sqlMode = isSqlLang(lang)
  let last = 0

  for (const match of code.matchAll(TOKEN_RE)) {
    const start = match.index
    if (start > last) tokens.push({ kind: 'plain', text: code.slice(last, start) })

    const [full, str, comment, decorator, num, ident, op] = match as ReadonlyArray<string | undefined>
    const raw = full ?? ''

    if (str !== undefined) {
      tokens.push({ kind: 'string', text: raw })
    } else if (comment !== undefined) {
      tokens.push({ kind: 'comment', text: raw })
    } else if (decorator !== undefined) {
      tokens.push({ kind: 'type', text: raw })
    } else if (num !== undefined) {
      tokens.push({ kind: 'number', text: raw })
    } else if (ident !== undefined) {
      const after = code.slice(start + raw.length)
      const isCall = /^\s*\(/.test(after)
      const isKw =
        KEYWORDS.has(raw) ||
        (sqlMode && SQL_KEYWORDS.has(raw.toLowerCase())) ||
        (raw.length >= 2 && raw === raw.toUpperCase() && SQL_KEYWORDS.has(raw.toLowerCase()))
      if (isKw) {
        tokens.push({ kind: 'keyword', text: raw })
      } else if (BUILTINS.has(raw) && !isCall) {
        tokens.push({ kind: 'builtin', text: raw })
      } else if (isCall) {
        tokens.push({ kind: 'fn', text: raw })
      } else if (/^[A-Z][A-Za-z0-9_]*$/.test(raw) && raw.length > 1) {
        tokens.push({ kind: 'type', text: raw })
      } else {
        tokens.push({ kind: 'plain', text: raw })
      }
    } else if (op !== undefined) {
      tokens.push({ kind: 'operator', text: raw })
    }

    last = start + raw.length
  }

  if (last < code.length) tokens.push({ kind: 'plain', text: code.slice(last) })
  return tokens
}

/** Tailored dark-editor palette matching Buddy's dark card surface. */
export const TOKEN_CLASS: Record<CodeTokenKind, string> = {
  plain: 'text-[#e6edf3]',
  comment: 'italic text-[#7d8590]',
  string: 'text-[#c3e88d]',
  number: 'text-[#f78c6c]',
  keyword: 'text-[#c792ea]',
  builtin: 'text-[#ffcb6b]',
  fn: 'text-[#82aaff]',
  type: 'text-[#89ddff]',
  operator: 'text-[#89ddff]',
}
