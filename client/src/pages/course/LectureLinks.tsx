import { Eye, FileText, FlaskConical, MousePointerClick, PlayCircle, Shapes } from 'lucide-react'
import { cn } from '#/lib/cn'
import { usePdfViewerStore } from '#/store/usePdfViewerStore'
import type { LucideIcon } from 'lucide-react'
import type { Lecture, LectureKind } from '#/types/api'
import type React from 'react'

const chip =
  'inline-flex h-7 items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[11px] font-semibold text-ink-2 transition hover:border-ink hover:text-ink'

const lessonKinds: Record<LectureKind, { label: string; icon: LucideIcon }> = {
  video_lecture: { label: 'Video', icon: PlayCircle },
  interactive_learning: { label: 'Interactive', icon: MousePointerClick },
  lab: { label: 'Lab', icon: FlaskConical },
  simulation: { label: 'Simulation', icon: Shapes },
  pdf: { label: 'Reading', icon: FileText },
}

const ExternalChip = ({ href, label, children }: { href: string; label: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={chip}>
    {children}
  </a>
)

type LectureLinksProps = { lecture: Lecture; title: string; className?: string }

/**
 * Up to three links under a lecture, each shown only when it is set: the lesson
 * and its PDF page on the LMS, both in a new tab, and the PDF file itself in
 * Buddy's pop-up viewer.
 */
export const LectureLinks = ({ lecture, title, className }: LectureLinksProps) => {
  const openPdf = usePdfViewerStore((s) => s.open)
  const { url, pdfUrl, pdfFileUrl } = lecture
  if (!url && !pdfUrl && !pdfFileUrl) return null
  const { label, icon: Icon } = lessonKinds[lecture.kind]
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {url ? (
        <ExternalChip href={url} label={`${label}: ${title} (LMS)`}>
          <Icon size={13} /> {label}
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
