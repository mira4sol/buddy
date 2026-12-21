import { Check, Copy } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'
import { cn } from '#/lib/cn'
import { TOKEN_CLASS, tokenizeCode } from '#/lib/highlightCode'

type KatexApi = {
  renderToString: (
    tex: string,
    options?: { displayMode?: boolean; throwOnError?: boolean; strict?: boolean; trust?: boolean },
  ) => string
}

let katexCache: KatexApi | null = null
let katexPromise: Promise<KatexApi> | null = null

const loadKatex = (): Promise<KatexApi> => {
  if (katexCache) return Promise.resolve(katexCache)
  if (!katexPromise) {
    katexPromise = Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(([mod]) => {
      const api: KatexApi = mod.default
      katexCache = api
      return api
    })
  }
  return katexPromise
}

export const MathPreview = ({ tex, display }: { tex: string; display: boolean }) => {
  const [katex, setKatex] = useState<KatexApi | null>(katexCache)
  useEffect(() => {
    if (katex) return
    let active = true
    void loadKatex().then((loaded) => {
      if (active) setKatex(loaded)
    })
    return () => {
      active = false
    }
  }, [katex])

  if (!katex) {
    return display ? (
      <div className="my-2 overflow-x-auto rounded-xl bg-paper px-3.5 py-2.5 text-center font-mono text-[13px] text-ink">
        {tex}
      </div>
    ) : (
      <code className="rounded bg-paper px-1 py-0.5 font-mono text-[12px]">{tex}</code>
    )
  }

  // `trust: false` restricts KaTeX to pure math markup with no links or raw HTML commands.
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: false, trust: false })

  if (display) {
    return (
      <div
        className="my-2 overflow-x-auto rounded-xl bg-paper px-4 py-3 text-center text-[15px] text-ink"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }
  return <span className="inline-block align-baseline" dangerouslySetInnerHTML={{ __html: html }} />
}

type Block =
  | { type: 'code'; lang: string; content: string }
  | { type: 'math'; content: string }
  | { type: 'text'; content: string }

const BLOCK_RE = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```|\$\$([\s\S]+?)\$\$/g

const parseBlocks = (input: string): Array<Block> => {
  const blocks: Array<Block> = []
  let last = 0
  for (const match of input.matchAll(BLOCK_RE)) {
    const start = match.index
    if (start > last) blocks.push({ type: 'text', content: input.slice(last, start) })
    const [, lang, code, math] = match as ReadonlyArray<string | undefined>
    if (code !== undefined) {
      blocks.push({ type: 'code', lang: lang ?? '', content: code.replace(/\n$/, '') })
    } else if (math !== undefined) {
      const expr = math.trim()
      if (expr) blocks.push({ type: 'math', content: expr })
    }
    last = start + match[0].length
  }
  if (last < input.length) blocks.push({ type: 'text', content: input.slice(last) })
  return blocks
}

/** Distinguishes prose currency ("$5 and $10") from inline math ("$2x + 1$", "$O(n \log n)$"). */
const looksLikeCurrencyProse = (inner: string) => /^\d[\d,.]*\s+[a-zA-Z]{2,}/.test(inner)

type InlineToken =
  | { type: 'text'; content: string }
  | { type: 'code'; content: string }
  | { type: 'math'; content: string }
  | { type: 'bold'; content: string }
  | { type: 'link'; url: string }

const INLINE_RE =
  /`([^`\n]+)`|\$(?!\$|\s)([^$\n]+?)(?<!\s)\$(?!\$)|\*\*([^*\n]+)\*\*|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/g

const parseInline = (input: string): Array<InlineToken> => {
  const tokens: Array<InlineToken> = []
  let last = 0
  for (const match of input.matchAll(INLINE_RE)) {
    const start = match.index
    if (start > last) tokens.push({ type: 'text', content: input.slice(last, start) })
    const [, code, math, bold, url] = match as ReadonlyArray<string | undefined>
    if (code !== undefined) {
      tokens.push({ type: 'code', content: code })
    } else if (math !== undefined) {
      if (looksLikeCurrencyProse(math)) {
        tokens.push({ type: 'text', content: match[0] })
      } else {
        tokens.push({ type: 'math', content: math.trim() })
      }
    } else if (bold !== undefined) {
      tokens.push({ type: 'bold', content: bold })
    } else if (url !== undefined) {
      tokens.push({ type: 'link', url })
    }
    last = start + match[0].length
  }
  if (last < input.length) tokens.push({ type: 'text', content: input.slice(last) })
  return tokens
}

/** True when a draft uses math, code, or bold formatting that benefits from a live preview. */
export const hasRichFormatting = (text: string) => {
  if (/\$\$[\s\S]+?\$\$/.test(text) || /```[\s\S]*?```/.test(text)) return true
  if (/`[^`\n]+`/.test(text) || /\*\*[^*\n]+\*\*/.test(text)) return true
  for (const m of text.matchAll(/\$(?!\$|\s)([^$\n]+?)(?<!\s)\$(?!\$)/g)) {
    if (!looksLikeCurrencyProse(m[1])) return true
  }
  return false
}

const InlineText = ({ content }: { content: string }) => (
  <>
    {parseInline(content).map((tok, i) => {
      if (tok.type === 'code') {
        return (
          <code key={i} className="rounded-md bg-paper px-1.5 py-0.5 font-mono text-[12.5px] text-ink">
            {tok.content}
          </code>
        )
      }
      if (tok.type === 'math') return <MathPreview key={i} tex={tok.content} display={false} />
      if (tok.type === 'bold') {
        return (
          <strong key={i} className="font-semibold">
            {tok.content}
          </strong>
        )
      }
      if (tok.type === 'link') {
        return (
          <a
            key={i}
            href={tok.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-ink-3 underline-offset-2 hover:decoration-ink"
          >
            {tok.url}
          </a>
        )
      }
      return <Fragment key={i}>{tok.content}</Fragment>
    })}
  </>
)

const CodeBlock = ({ lang, content }: { lang: string; content: string }) => {
  const [copied, setCopied] = useState(false)
  const tokens = useMemo(() => tokenizeCode(content, lang), [content, lang])
  const copy = () => {
    void navigator.clipboard.writeText(content).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }
  return (
    <div className="my-2 overflow-hidden rounded-xl bg-ink text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-1.5 text-[11px] text-white/60">
        <span className="font-mono">{lang || 'code'}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check size={12} className="text-hl" /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-[12.5px] leading-[19px]">
        <code>
          {tokens.map((tok, i) =>
            tok.kind === 'plain' ? (
              <Fragment key={i}>{tok.text}</Fragment>
            ) : (
              <span key={i} className={TOKEN_CLASS[tok.kind]}>
                {tok.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  )
}

/** Renders student notes and replies with KaTeX math, code blocks, bold text, and clickable links. */
export const RichText = ({ text, className }: { text: string; className?: string }) => {
  const blocks = parseBlocks(text)
  return (
    <div className={cn('space-y-1.5 break-words text-[14px] leading-[21px]', className)}>
      {blocks.map((block, i) => {
        if (block.type === 'math') return <MathPreview key={i} tex={block.content} display />
        if (block.type === 'code') return <CodeBlock key={i} lang={block.lang} content={block.content} />
        const trimmed = block.content.replace(/^\n+|\n+$/g, '')
        if (!trimmed) return null
        return (
          <p key={i} className="whitespace-pre-wrap break-words">
            <InlineText content={trimmed} />
          </p>
        )
      })}
    </div>
  )
}
