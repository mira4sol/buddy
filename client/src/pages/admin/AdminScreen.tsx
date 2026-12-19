import { ShieldCheck } from 'lucide-react'
import { ConsoleScreen } from '#/components/layout/ConsoleScreen'
import type React from 'react'

type AdminScreenProps = { title: string; actions?: React.ReactNode; children: React.ReactNode }

export const AdminScreen = (props: AdminScreenProps) => (
  <ConsoleScreen eyebrow="Admin console" icon={ShieldCheck} {...props} />
)
