import { useState } from 'react'
import { Button } from './Button'
import type React from 'react'

type ConfirmButtonProps = {
  /** The first button, e.g. an icon and "Remove". */
  children: React.ReactNode
  /** Asked before anything happens: "Remove for every student?" */
  question: string
  confirmLabel: string
  onConfirm: () => void
  pending?: boolean
  disabled?: boolean
  /** Why it is disabled, or the accessible name of an icon-only button. */
  title?: string
}

/** A small button that asks once more before doing something that can't be undone. */
export const ConfirmButton = ({ children, question, confirmLabel, onConfirm, pending = false, disabled, title }: ConfirmButtonProps) => {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <Button variant="outline" size="sm" disabled={disabled} title={title} aria-label={title} onClick={() => setAsking(true)} className="disabled:opacity-40">
        {children}
      </Button>
    )
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-[12px] font-semibold text-behind">{question}</span>
      <Button variant="outline" size="sm" onClick={() => setAsking(false)}>
        Cancel
      </Button>
      <Button
        variant="behind"
        size="sm"
        disabled={pending}
        onClick={() => {
          onConfirm()
          setAsking(false)
        }}
      >
        {confirmLabel}
      </Button>
    </span>
  )
}
