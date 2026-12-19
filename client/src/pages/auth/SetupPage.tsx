import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { firstName, termName } from '#/lib/labels'
import { toE164 } from '#/lib/whatsapp'
import { meQueries } from '#/hooks/me/queries'
import { useMe } from '#/hooks/me/useMe'
import { useSignOut } from '#/hooks/me/useSignOut'
import { finishSetup } from '#/services/me.service'
import { Avatar } from '#/components/ui/Avatar'
import { buttonClass } from '#/components/ui/Button'
import { Spinner } from '#/components/ui/Spinner'
import { AuthLayout } from './AuthLayout'
import { GroupPicker } from './GroupPicker'
import { WhatsappField } from './WhatsappField'

/** First visit: the study group the class assigned, and a WhatsApp number. */
export const SetupPage = () => {
  const me = useMe()
  const { data } = useSuspenseQuery(meQueries.setup())
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const signOut = useSignOut()
  const [groupId, setGroupId] = useState(me.class?.group?.id ?? null)
  const [whatsapp, setWhatsapp] = useState('')
  const [touched, setTouched] = useState(false)
  const [tried, setTried] = useState(false)
  const number = toE164(whatsapp)
  const needsGroup = data.groups.length > 0 && groupId === null

  const save = useMutation({
    mutationFn: finishSetup,
    onSuccess: async () => {
      // The guard reads the cached account, so refresh it before leaving this page.
      await queryClient.refetchQueries({ queryKey: meQueries.me().queryKey })
      await navigate({ to: '/', replace: true })
    },
  })

  return (
    <AuthLayout eyebrow="Almost there" headline={`Good to have you, ${firstName(me.name)}`}>
      <div className="flex items-center gap-3">
        <Avatar name={me.name} src={me.avatar} size={48} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{me.name}</div>
          <div className="truncate text-[12px] text-ink-2">{me.email}</div>
        </div>
        <button
          type="button"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
          className="text-[12px] font-semibold text-ink-2 underline underline-offset-2"
        >
          Not you?
        </button>
      </div>
      {me.class ? (
        <p className="mt-4 rounded-2xl bg-hl-soft px-4 py-3 text-[13px] ring-1 ring-hl">
          <b className="font-semibold">{me.class.department}</b> · {me.class.name}
          {me.class.term ? ` · ${termName(me.class.term)}` : ''}
        </p>
      ) : null}
      <form
        noValidate
        className="mt-7 flex flex-col gap-7"
        onSubmit={(e) => {
          e.preventDefault()
          setTried(true)
          setTouched(true)
          if (number && !needsGroup) save.mutate({ whatsapp: number, groupId })
        }}
      >
        {data.groups.length > 0 ? (
          <GroupPicker groups={data.groups} value={groupId} onChange={setGroupId} missing={tried && needsGroup} />
        ) : (
          <p className="rounded-2xl bg-surface p-4 text-[13px] text-ink-2">
            Your class has no study groups yet. You can carry on, and an admin will add you to one later.
          </p>
        )}
        <WhatsappField value={whatsapp} onChange={setWhatsapp} touched={touched && whatsapp !== '' ? true : tried} onBlur={() => setTouched(true)} />
        <button type="submit" disabled={save.isPending} className={buttonClass({ variant: 'lime', size: 'block', className: 'disabled:opacity-60' })}>
          {save.isPending ? <Spinner /> : null}
          {save.isPending ? 'Saving…' : 'Start reading'}
          {save.isPending ? null : <ArrowRight size={18} />}
        </button>
      </form>
    </AuthLayout>
  )
}
