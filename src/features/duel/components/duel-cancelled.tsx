import type { DuelAbort } from '@joutio/client/game'
import { HourglassLowIcon, UserCircleDashedIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useStartMatchmaking, type PlayTopic } from '@/features/play'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState } from '@/ui'

/**
 * Partie sans bilan (`etats-systeme.md`, lab `duel.tsx`) : « Adversaire absent » si elle n'a pas démarré faute de l'autre,
 * « Partie annulée » si c'est ce joueur qui a manqué, « Partie expirée » sinon. Elo inchangé. Refaire une recherche
 * remplace le duel par l'appariement.
 */
export function DuelCancelled({ reason, topic }: { reason: DuelAbort | 'EXPIRED'; topic?: PlayTopic }) {
  const t = useT()
  const navigate = useNavigate()
  const back = () => (topic ? void navigate(ROUTES.topic(topic.topicId), { replace: true }) : void navigate(ROUTES.home, { replace: true }))
  const search = useStartMatchmaking({ replace: true })
  return (
    <div className="grid h-full place-items-center bg-jo-bg px-4 pt-[var(--jo-safe-top,0px)] pb-[var(--jo-safe-bottom,0px)] text-jo-text">
      <EmptyState
        icon={reason === 'ABSENT' ? UserCircleDashedIcon : HourglassLowIcon}
        title={t(reason === 'ABSENT' ? 'duel.absent' : reason === 'EXPIRED' ? 'duel.expired' : 'mm.abortCancelled')}
        description={t(reason === 'ABSENT' ? 'duel.absentText' : reason === 'EXPIRED' ? 'duel.expiredText' : 'mm.abortCancelledText')}
        action={
          <div className="grid gap-2">
            {topic && (
              <Button full loading={search.isPending} onClick={() => topic && search.start(topic.topicId)}>
                {t('duel.searchAgain')}
              </Button>
            )}
            <Button full variant="plain" tone="neutral" onClick={back}>
              {t('duel.backToTopic')}
            </Button>
          </div>
        }
      />
    </div>
  )
}
