import { InviteBoard } from '#/components/invites/InviteBoard'
import { ClassScreen, useActiveClass } from './ClassScreen'

export const ClassInvitesPage = () => {
  const department = useActiveClass()
  return (
    <ClassScreen title="Invite links">
      <InviteBoard department={department} />
    </ClassScreen>
  )
}
