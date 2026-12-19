import { useToastStore } from '#/store/useToastStore'

/** Shows the latest toast: under the status bar on mobile, top right on desktop. */
export const ToastHost = () => {
  const toast = useToastStore((s) => s.toast)
  const dismiss = useToastStore((s) => s.dismiss)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-[calc(env(safe-area-inset-top)+16px)] z-50 lg:left-auto lg:right-6 lg:top-6 lg:w-[380px]"
    >
      {toast ? (
        <div
          key={toast.key}
          className="flex animate-toast-in items-center gap-3 rounded-2xl bg-ink p-3 text-white shadow-toast"
        >
          {toast.badge ? (
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-hl text-[13px] font-bold text-ink">
              {toast.badge}
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold">{toast.title}</div>
            {toast.sub ? <div className="truncate text-[12px] text-white/70">{toast.sub}</div> : null}
          </div>
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick()
                dismiss()
              }}
              className="pointer-events-auto h-9 shrink-0 rounded-full bg-white/12 px-4 text-[13px] font-semibold text-hl transition hover:bg-white/20"
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
