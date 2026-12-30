import type { ReactNode } from 'react'
import { TabNav } from '@/features/shell'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Screen, SectionHeader, useRegular } from '@/ui'
import { CARD } from '../lib/settings-options'

/**
 * Cadre d'une page des Réglages : retour « Profil » à la racine, « Réglages » dans une catégorie, la catégorie `parent` dans une
 * page poussée. En largeur « regular », la racine s'ouvre par le rail et n'a pas de retour.
 */
export function SettingsScreen({
  title,
  root = false,
  parent,
  overlay,
  children,
}: {
  title: string
  root?: boolean
  /** Page poussée depuis une catégorie (Joueurs bloqués depuis Confidentialité). */
  parent?: { path: string; label: string }
  overlay?: ReactNode
  children: ReactNode
}) {
  const t = useT()
  const regular = useRegular()
  const back = useBack(parent?.path ?? (root ? ROUTES.me : ROUTES.settings))
  const label = parent?.label ?? t(root ? 'nav.profile' : 'profile.settings')
  return (
    <Screen back={root && regular ? undefined : label} title={title} onBack={back} bottomNav={<TabNav active="settings" />} overlay={overlay}>
      <div className="grid gap-6 px-4 pt-2 pb-8">{children}</div>
    </Screen>
  )
}

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      {title && <SectionHeader title={title} />}
      <div className={CARD}>{children}</div>
    </section>
  )
}
