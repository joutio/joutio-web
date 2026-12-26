import { ChartLineUpIcon, CheckIcon, CrownSimpleIcon, LightningIcon, PencilSimpleIcon, ProhibitIcon, UserCircleIcon } from '@phosphor-icons/react'
import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useT, type MessageKey, type Translator } from '@/lib/i18n'
import { Button, ListRow, MobileSheet } from '@/ui'
import { usePremiumSheet, type PremiumContext } from '../premium-store'

/** Avantages sans chiffres (`premium.md` § 1) : seule l'accroche est chiffrée, par le refus qui l'ouvre. */
const PERKS: readonly { icon: typeof ProhibitIcon; label: MessageKey }[] = [
  { icon: ProhibitIcon, label: 'premium.perkAds' },
  { icon: LightningIcon, label: 'premium.perkLimits' },
  { icon: ChartLineUpIcon, label: 'premium.perkStats' },
  { icon: UserCircleIcon, label: 'premium.perkAvatars' },
  { icon: PencilSimpleIcon, label: 'premium.perkCreation' },
]

/** L'accroche : l'offre, ou le plafond atteint chiffré par le refus (le plafond du joueur, celui de Premium). */
function pitchOf(context: PremiumContext, t: Translator): string {
  if (context === 'offer') return t('premium.soonPitch')
  if (context === 'team') return t('premium.limitTeam')
  const { limit, premiumLimit: premium } = context
  switch (context.reason) {
    case 'quota':
      return t('premium.quotaReason', { limit, premium })
    case 'drafts':
      return t('premium.limitDrafts', { limit, premium })
    case 'topics':
      return t('premium.limitTopics', { premium })
    case 'questions':
      return t('premium.limitQuestions', { limit, premium })
    case 'frozen':
      return t('premium.limitFrozen', { premium })
    case 'team':
      return t('premium.limitTeam')
  }
}

/**
 * Premium (`design/specs/screens/premium.md`, lab `/screens/premium?view=compact`, variante Bientôt) : couronne,
 * accroche, cinq avantages, puis « Rejoindre la liste ». Ni prix ni essai tant que l'offre n'est pas ouverte.
 */
export function PremiumHost() {
  const t = useT()
  const { open, context, joined, close, join } = usePremiumSheet()
  return (
    <MobileSheet
      open={open}
      onClose={close}
      title={t('premium.title')}
      tall
      footer={
        <div className="grid gap-2">
          <Button full icon={joined ? CheckIcon : undefined} variant={joined ? 'gray' : 'filled'} tone={joined ? 'neutral' : 'accent'} disabled={joined} onClick={join}>
            {t(joined ? 'premium.joined' : 'premium.join')}
          </Button>
          <p className="jo-type-caption m-0 text-center text-pretty text-jo-muted">{t('premium.waitlistText')}</p>
        </div>
      }
    >
      <div className="grid gap-4">
        <div className="grid justify-items-center gap-2 text-center">
          <span className="grid size-16 -rotate-6 place-items-center rounded-jo-lg bg-jo-accent text-jo-on-accent">
            <CrownSimpleIcon size={32} weight="fill" aria-hidden />
          </span>
          <h2 className="jo-type-title-2 m-0 text-balance">{t('premium.headline')}</h2>
          <p className="jo-type-callout m-0 text-pretty text-jo-muted">{pitchOf(context, t)}</p>
        </div>
        <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
          {PERKS.map((perk, index) => (
            <ListRow key={perk.label} icon={perk.icon} label={t(perk.label)} control="none" last={index === PERKS.length - 1} />
          ))}
        </div>
      </div>
    </MobileSheet>
  )
}

/** `/premium` (`web.md` § 2) : la feuille s'ouvre par-dessus l'Accueil, comme depuis n'importe quelle entrée. */
export function PremiumRoute() {
  const show = usePremiumSheet((state) => state.show)
  useEffect(() => show(), [show])
  return <Navigate to="/" replace />
}
