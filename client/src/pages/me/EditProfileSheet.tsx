import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { formatWhatsapp, toE164 } from '#/lib/whatsapp'
import { useMe } from '#/hooks/me/useMe'
import { useSignOut } from '#/hooks/me/useSignOut'
import { useAction } from '#/hooks/useAction'
import { updateMe } from '#/services/me.service'
import { BottomSheet } from '#/components/ui/BottomSheet'
import { Button } from '#/components/ui/Button'
import { WhatsappField } from '#/pages/auth/WhatsappField'

const Body = ({ onClose }: { onClose: () => void }) => {
  const me = useMe()
  const signOut = useSignOut()
  const save = useAction(updateMe, () => ({ title: 'WhatsApp number saved' }))
  const [whatsapp, setWhatsapp] = useState(me.whatsapp ? formatWhatsapp(me.whatsapp) : '')
  const [touched, setTouched] = useState(false)
  const number = toE164(whatsapp)
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13px] leading-5 text-ink-2">
        Your name and photo come from your Google account and refresh each time you sign in. To change study group, ask an admin.
      </p>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (number) save.mutate({ whatsapp: number }, { onSuccess: onClose })
        }}
      >
        <WhatsappField value={whatsapp} onChange={setWhatsapp} touched={touched} onBlur={() => setTouched(true)} />
        <Button type="submit" size="lg" disabled={save.isPending || number === me.whatsapp} className="disabled:opacity-40">
          {save.isPending ? 'Saving…' : 'Save number'}
        </Button>
      </form>
      <Button variant="behind" size="lg" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        <LogOut size={16} /> {signOut.isPending ? 'Signing out…' : 'Sign out'}
      </Button>
    </div>
  )
}

export const EditProfileSheet = ({ open, onClose }: { open: boolean; onClose: () => void }) => (
  <BottomSheet open={open} onClose={onClose} title="Your account">
    {open ? <Body onClose={onClose} /> : null}
  </BottomSheet>
)
