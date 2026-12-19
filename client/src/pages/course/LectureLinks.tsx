import { Eye, FileText, MousePointerClick, PlayCircle } from 'lucide-react'
import { cn } from '#/lib/cn'
import { usePdfViewerStore } from '#/store/usePdfViewerStore'
import type { Lecture } from '#/types/study'
import type React from 'react'

const chip =
  'inline-flex h-7 items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[11px] font-semibold text-ink-2 transition hover:border-ink hover:text-ink'

const ExternalChip = ({ href, label, children }: { href: string; label: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={chip}>
    {children}
  </a>
)

type LectureLinksProps = { lecture: Lecture; className?: string }

/**
 * Up to three links under a lecture, each shown only when the LMS gave it:
 * the lesson (video or interactive) and its PDF page on the LMS, both in a new
 * tab, and the PDF file itself in Quad's pop-up viewer.
 */
export const LectureLinks = ({ lecture, className }: LectureLinksProps) => {
  const openPdf = usePdfViewerStore((s) => s.open)
  const { url, pdf_url: pdfUrl, pdf_file_url: pdfFileUrl, title } = lecture
  if (!url && !pdfUrl && !pdfFileUrl) return null
  const interactive = lecture.kind === 'interactive_learning'
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {url ? (
        <ExternalChip href={url} label={`${interactive ? 'Open interactive lesson' : 'Watch video'}: ${title} (LMS)`}>
          {interactive ? <MousePointerClick size={13} /> : <PlayCircle size={13} />}
          {interactive ? 'Interactive' : 'Video'}
        </ExternalChip>
      ) : null}
      {pdfUrl ? (
        <ExternalChip href={pdfUrl} label={`PDF page on the LMS: ${title}`}>
          <FileText size={13} /> LMS PDF
        </ExternalChip>
      ) : null}
      {pdfFileUrl ? (
        <button
          type="button"
          onClick={() => openPdf(pdfFileUrl, title)}
          aria-label={`Read the PDF here: ${title}`}
          className={cn(chip, 'border-ink bg-ink text-white hover:text-hl')}
        >
          <Eye size={13} /> View PDF
        </button>
      ) : null}
    </div>
  )
}
