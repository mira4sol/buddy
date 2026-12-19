import { create } from 'zustand'
import type { Toast } from '#/types/study'

const TOAST_MS = 2600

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
    timer = setTimeout(() => set({ toast: null }), TOAST_MS)
  },
  dismiss: () => {
    clearTimeout(timer)
    set({ toast: null })
  },
}))
