import { create } from 'zustand'

type PdfViewerState = {
  pdf: { url: string; title: string } | null
  open: (url: string, title: string) => void
  close: () => void
}

/** The PDF shown in the pop-up viewer (one viewer for the whole app). */
export const usePdfViewerStore = create<PdfViewerState>()((set) => ({
  pdf: null,
  open: (url, title) => set({ pdf: { url, title } }),
  close: () => set({ pdf: null }),
}))
