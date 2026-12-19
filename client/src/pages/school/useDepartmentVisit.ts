import { useNavigate } from '@tanstack/react-router'
import { useToastStore } from '#/store/useToastStore'
import type { Department } from '#/types/study'

/** Opening your own department goes in; others only show a note for now. */
export const useDepartmentVisit = () => {
  const navigate = useNavigate()
  const show = useToastStore((s) => s.show)
  return (department: Department) => {
    if (department.yours) {
      void navigate({ to: '/school/ai' })
      return
    }
    show({ title: department.name, sub: 'Only the AI department is open in this preview' })
  }
}
