import type { GuestReason } from '@joutio/client/account'
import { UserIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { Button, EmptyState, Screen } from '@/ui'
import { TabNav } from './tab-nav'

const CONTENT = {
  social: { label: 'nav.social', icon: UsersThreeIcon, title: 'guest.socialTitle', text: 'guest.socialText' },
  profile: { label: 'nav.profile', icon: UserIcon, title: 'guest.profileTitle', text: 'guest.profileText' },
} as const

export type GuestTabProps = { tab: keyof typeof CONTENT; onAsk: (reason: GuestReason) => void }

/** Social et Profil d'un invité : ce que l'onglet lui apporterait, et la page du compte. */
export function GuestTab({ tab, onAsk }: GuestTabProps) {
  const t = useT()
  const { label, icon, title, text } = CONTENT[tab]
  return (
    <Screen title={t(label)} bottomNav={<TabNav active={tab} />}>
      <EmptyState icon={icon} title={t(title)} description={t(text)} action={<Button onClick={() => onAsk(tab)}>{t('guest.createAccount')}</Button>} />
    </Screen>
  )
}
