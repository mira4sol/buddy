import { create } from 'zustand'

type ConsoleState = {
  /** The class an admin picked in the class console; null = their own. */
  classId: string | null
  openClass: (classId: string) => void
}

export const useConsoleStore = create<ConsoleState>()((set) => ({
  classId: null,
  openClass: (classId) => set({ classId }),
}))
