import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type React from 'react'
import { IconButton } from './IconButton'

type BottomSheetProps = {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

/**
 * Modal sheet from the bottom of the screen; a centred dialog on desktop
 * (a native <dialog>: Esc and focus trap for free).
 */
export const BottomSheet = ({ open, onClose, title, children }: BottomSheetProps) => {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-ink/40 open:animate-toast-in lg:m-auto lg:max-w-[460px]"
    >
      <div className="rounded-t-[28px] bg-paper px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 lg:rounded-[28px] lg:px-5 lg:pb-5 lg:pt-4">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-star-off lg:hidden" />
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          <IconButton label="Close" size={34} onClick={onClose}>
            <X size={17} />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
