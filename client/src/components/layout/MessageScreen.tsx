import type React from 'react'

type MessageScreenProps = { title: string; children: React.ReactNode; action?: React.ReactNode }

/** Centred title, sentence and button: not found, errors, no class yet. */
export const MessageScreen = ({ title, children, action }: MessageScreenProps) => (
  <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 p-8 text-center">
    <h1 className="text-[28px] font-bold tracking-[-0.6px]">{title}</h1>
    <p className="max-w-[420px] text-[15px] text-ink-2">{children}</p>
    {action}
  </div>
)
