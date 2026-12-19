import type { ClassManager, UserRole } from '#/types/study'

type Person = { id: string; role: UserRole; department: string }

/** Admins, the class's reps and its appointed managers can run a class. */
export const canManageClass = (person: Person, department: string, managers: ReadonlyArray<ClassManager>) =>
  person.role === 'admin' ||
  (person.department === department &&
    (person.role === 'course_rep' || managers.some((m) => m.department === department && m.userId === person.id)))

/** Only admins and the class's reps appoint or remove managers. */
export const canAppointManagers = (person: Person, department: string) =>
  person.role === 'admin' || (person.role === 'course_rep' && person.department === department)
