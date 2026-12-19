import { InviteBoard } from '#/components/invites/InviteBoard'
import { ClassScreen, useActiveClass } from './ClassScreen'

export const ClassInvitesPage = () => {
  const { id } = useActiveClass()
  return (
    <ClassScreen title="Invite links">
      <InviteBoard key={id} classId={id} />
    </ClassScreen>
  )
}
