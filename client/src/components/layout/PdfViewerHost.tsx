import { ExternalLink, LoaderCircle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePdfViewerStore } from '#/store/usePdfViewerStore'
import { IconButton } from '#/components/ui/IconButton'

/**
 * Pop-up PDF reader: full screen on mobile, a large panel on desktop. The
 * browser's own viewer renders the file; "Open" is the fallback for phones
 * whose browsers only show the first page in a frame.
 */
export const PdfViewerHost = () => {
  const pdf = usePdfViewerStore((s) => s.pdf)
  const close = usePdfViewerStore((s) => s.close)
  const ref = useRef<HTMLDialogElement>(null)
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (pdf && !dialog.open) dialog.showModal()
    if (!pdf && dialog.open) dialog.close()
  }, [pdf])

  const loading = pdf !== null && loadedUrl !== pdf.url

  return (
    <dialog
      ref={ref}
      aria-label={pdf?.title ?? 'PDF'}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ink/60 open:animate-screen-in lg:m-auto lg:h-[88dvh] lg:w-[min(960px,92vw)]"
    >
      {pdf ? (
        <div className="flex h-full flex-col overflow-hidden bg-night lg:rounded-[24px]">
          <header className="flex items-center gap-3 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] text-white lg:pt-3">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-[.06em] text-white/50">PDF</div>
              <h2 className="truncate text-[15px] font-semibold">{pdf.title}</h2>
            </div>
            <a
              href={pdf.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-[13px] font-semibold hover:bg-white/20"
            >
              <ExternalLink size={14} /> Open
            </a>
            <IconButton label="Close PDF" size={36} onClick={close} className="bg-white/10 text-white hover:bg-white/20">
              <X size={18} />
            </IconButton>
          </header>
          <div className="relative flex-1 bg-night-2">
            {loading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/70">
                <LoaderCircle size={26} className="animate-spin" />
                <span className="text-[13px]">Loading PDF…</span>
              </div>
            ) : null}
            <iframe
              key={pdf.url}
              src={pdf.url}
              title={pdf.title}
              onLoad={() => setLoadedUrl(pdf.url)}
              className="size-full border-0 bg-white"
            />
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
