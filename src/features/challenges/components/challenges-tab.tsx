import { SwordIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, SectionHeader, SeeAllRow } from '@/ui'
import type { ChallengeList } from '../hooks/use-challenge-list'
import { ChallengeRow } from './challenge-row'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/** Les reçus n'ont pas de plafond : l'onglet en montre quelques-uns, la ligne de fin ouvre la liste. */
const RECEIVED_PREVIEW = 3

/**
 * Onglet Défis de Social (`social.md` § Défis, lab `social.tsx`) : Reçus d'abord, ils attendent une réponse, puis Envoyés.
 * Une section vide disparaît.
 */
export function ChallengesTab({ list: { received, counts, sent, actions, now }, onPlayers }: { list: ChallengeList; onPlayers: () => void }) {
  const t = useT()
  const navigate = useNavigate()
  if (received.length + sent.length === 0)
    return (
      <EmptyState
        icon={SwordIcon}
        title={t('challenges.emptyTitle')}
        description={t('challenges.emptyText')}
        action={
          <Button full onClick={onPlayers}>
            {t('challenges.challengePlayer')}
          </Button>
        }
      />
    )
  const more = (counts?.received ?? 0) > RECEIVED_PREVIEW
  const preview = received.slice(0, RECEIVED_PREVIEW)
  const openAll = () => void navigate(ROUTES.receivedChallenges)
  return (
    <div className="grid content-start gap-6 px-4 pt-1 pb-8">
      {received.length > 0 && (
        <section className="grid gap-3">
          <SectionHeader
            title={t('challenges.received')}
            action={
              more && (
                <Button size="S" variant="plain" className="-mr-3" onClick={openAll}>
                  {t('home.seeAll')}
                </Button>
              )
            }
          />
          <div className={CARD}>
            {preview.map((challenge, index) => (
              <ChallengeRow key={challenge.challengeId} challenge={challenge} kind="received" last={!more && index === preview.length - 1} now={now} actions={actions} />
            ))}
            <SeeAllRow attached total={counts?.received ?? 0} shown={RECEIVED_PREVIEW} noun="challenges" onClick={openAll} />
          </div>
        </section>
      )}
      {sent.length > 0 && (
        <section className="grid gap-3">
          <SectionHeader title={t('challenges.sent')} />
          <div className={CARD}>
            {sent.map((challenge, index) => (
              <ChallengeRow key={challenge.challengeId} challenge={challenge} kind="sent" last={index === sent.length - 1} now={now} actions={actions} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
