import { Link } from '@tanstack/react-router'
import { useMe } from '#/hooks/me/useMe'
import { Avatar } from '#/components/ui/Avatar'

type ProfileAvatarLinkProps = { size?: number }

export const ProfileAvatarLink = ({ size = 36 }: ProfileAvatarLinkProps) => {
  const { name, avatar } = useMe()
  return (
    <Link to="/me" aria-label="Your profile" className="shrink-0 rounded-full">
      <Avatar name={name} src={avatar} size={size} />
    </Link>
  )
}
