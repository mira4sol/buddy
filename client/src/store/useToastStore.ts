import { create } from 'zustand'
import type { Toast } from '#/types/study'

const TOAST_MS = 2600
/** Toasts with a button (Undo) stay longer so there is time to press it. */
const ACTION_TOAST_MS = 5000

type ToastState = {
  toast: (Toast & { key: number }) | null
  show: (toast: Toast) => void
  dismiss: () => void
}

let timer: ReturnType<typeof setTimeout> | undefined

export const useToastStore = create<ToastState>()((set) => ({
  toast: null,
  show: (toast) => {
    clearTimeout(timer)
    set({ toast: { ...toast, key: Date.now() } })
    timer = setTimeout(() => set({ toast: null }), toast.action ? ACTION_TOAST_MS : TOAST_MS)
  },
  dismiss: () => {
    clearTimeout(timer)
    set({ toast: null })
  },
}))
