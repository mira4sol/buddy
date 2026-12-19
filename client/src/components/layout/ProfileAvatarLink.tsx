import { Link } from '@tanstack/react-router'
import { person } from '#/lib/sample-data'
import { Avatar } from '#/components/ui/Avatar'

type ProfileAvatarLinkProps = { size?: number }

export const ProfileAvatarLink = ({ size = 36 }: ProfileAvatarLinkProps) => (
  <Link to="/me" aria-label="Your profile" className="shrink-0 rounded-full">
    <Avatar src={person('you').avatar} size={size} />
  </Link>
)
