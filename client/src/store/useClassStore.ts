import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { dayKey } from '#/lib/date'
import { initialGroups, initialManagers, initialMembership, myClass } from '#/lib/sample-admin'
import type { ClassManager, StudyGroup } from '#/types/study'

type ClassState = {
  groups: Array<StudyGroup>
  /** User id -> study group id. A user is in at most one group. */
  membership: Record<string, string>
  managers: Array<ClassManager>
  /** The class the Class console is looking at (admins can switch). */
  activeClass: string

  createGroup: (department: string, name: string, by: string) => StudyGroup
  renameGroup: (groupId: string, name: string) => void
  /** Only empty groups can be deleted. Returns false otherwise. */
  deleteGroup: (groupId: string) => boolean
  /** Puts a user in a group (sign-up, or an admin reassigning them). */
  assign: (userId: string, groupId: string) => void
  /** Takes a user out of their group. */
  unassign: (userId: string) => void
  addManager: (department: string, userId: string, by: string) => void
  removeManager: (department: string, userId: string) => void
  setActiveClass: (department: string) => void
}

/**
 * Study groups, who is in them and who manages each class. Kept in
 * localStorage for the sample session; the API replaces this.
 */
export const useClassStore = create<ClassState>()(
  persist(
    (set, get) => ({
      groups: initialGroups,
      membership: initialMembership,
      managers: initialManagers,
      activeClass: myClass,

      createGroup: (department, name, by) => {
        const group: StudyGroup = {
          id: crypto.randomUUID(),
          department,
          name,
          createdBy: by,
          createdDay: dayKey(new Date()),
        }
        set((s) => ({ groups: [...s.groups, group] }))
        return group
      },
      renameGroup: (groupId, name) =>
        set((s) => ({ groups: s.groups.map((g) => (g.id === groupId ? { ...g, name } : g)) })),
      deleteGroup: (groupId) => {
        if (Object.values(get().membership).includes(groupId)) return false
        set((s) => ({ groups: s.groups.filter((g) => g.id !== groupId) }))
        return true
      },
      assign: (userId, groupId) => set((s) => ({ membership: { ...s.membership, [userId]: groupId } })),
      unassign: (userId) =>
        set((s) => ({ membership: Object.fromEntries(Object.entries(s.membership).filter(([id]) => id !== userId)) })),
      addManager: (department, userId, by) =>
        set((s) =>
          s.managers.some((m) => m.department === department && m.userId === userId)
            ? s
            : { managers: [...s.managers, { department, userId, addedBy: by, addedDay: dayKey(new Date()) }] },
        ),
      removeManager: (department, userId) =>
        set((s) => ({ managers: s.managers.filter((m) => !(m.department === department && m.userId === userId)) })),
      setActiveClass: (activeClass) => set({ activeClass }),
    }),
    { name: 'quad-sample-class', storage: createJSONStorage(() => localStorage) },
  ),
)

/** Groups of one class, in name order ("Study group 2" before "Study group 10"). */
export const groupsOf = (groups: Array<StudyGroup>, department: string) =>
  groups
    .filter((g) => g.department === department)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))

/** Members per group id. */
export const memberCounts = (membership: Record<string, string>) =>
  Object.values(membership).reduce<Record<string, number>>((acc, id) => {
    acc[id] = (acc[id] ?? 0) + 1
    return acc
  }, {})
