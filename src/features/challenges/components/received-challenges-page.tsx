import { CHALLENGE_SORTS, DEFAULT_CHALLENGE_SORT, type ChallengeSort } from '@joutio/client/game'
import { LightningIcon, SwordIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TabNav } from '@/features/shell'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { errorText, toastError } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { SortSheet } from '@/shared/sort-sheet'
import { Button, EmptyState, FeedFooter, ListSummary, Screen, Skeleton } from '@/ui'
import { useChallengeList } from '../hooks/use-challenge-list'
import { ChallengeRow } from './challenge-row'

/** Deux actions par ligne : la page est plus courte que celle des joueurs. */
const PAGE_SIZE = 10

/**
 * Tous les défis reçus (`social.md` § Page Défis reçus), poussés depuis l'onglet Défis : triés, paginés, et « Tout refuser » une
 * fois la liste parcourue, confirmé.
 */
export function ReceivedChallengesPage() {
  const t = useT()
  const navigate = useNavigate()
  const [sort, setSort] = useState<ChallengeSort>(DEFAULT_CHALLENGE_SORT)
  const [sortOpen, setSortOpen] = useState(false)
  const { screen, received, counts, actions, now } = useChallengeList({ sort, size: PAGE_SIZE })
  const total = counts?.received ?? 0
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.socialSection('challenges'), { replace: true }))

  // Un refus par défi, envoyés ensemble ; l'écran se relit sur `CHALLENGES`.
  const [decliningAll, setDecliningAll] = useState(false)
  const declineAll = () => {
    setDecliningAll(true)
    void Promise.all(received.map(({ challengeId }) => actions.decline.mutateAsync({ path: { challengeId } })))
      .catch((error) => toastError(error, t('challenges.declineError')))
      .finally(() => setDecliningAll(false))
  }
  const refuseAll = () =>
    showDialog({
      title: t('challenges.refuseAllTitle', { count: total }),
      message: t('challenges.refuseAllText'),
      icon: LightningIcon,
      tone: 'danger',
      actions: [
        { label: t('challenges.refuseAll'), variant: 'filled', tone: 'destructive', onClick: declineAll },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <Screen
      title={t('challenges.receivedTitle')}
      back={t('nav.social')}
      onBack={back}
      bottomNav={<TabNav active="social" />}
      overlay={<SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sorts={CHALLENGE_SORTS} value={sort} onChange={setSort} />}
    >
      {screen.isPending ? (
        <div className="grid gap-2 px-4 pt-1 pb-6" aria-label={t('common.loading')}>
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} shape="card" className="h-28" />
          ))}
        </div>
      ) : screen.isError && !screen.isFetchNextPageError ? (
        <EmptyState
          icon={WarningCircleIcon}
          title={t('challenges.errorTitle')}
          description={errorText(screen.error)}
          action={
            <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : received.length === 0 ? (
        <EmptyState icon={SwordIcon} title={t('challenges.noReceived')} />
      ) : (
        <div className="grid content-start gap-4 px-4 pt-1 pb-8">
          <ListSummary
            count={t(total > 1 ? 'challenges.receivedMany' : 'challenges.receivedOne', { count: total })}
            sort={t(CHALLENGE_SORTS.find(({ value }) => value === sort)?.label ?? 'challenges.sortExpiry')}
            onSort={() => setSortOpen(true)}
          />
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            {received.map((challenge, index) => (
              <ChallengeRow key={challenge.challengeId} challenge={challenge} kind="received" last={index === received.length - 1} now={now} actions={actions} decliningAll={decliningAll} />
            ))}
          </div>
          <FeedFooter {...feedFooterProps(screen, (page) => page.received)} endLabel={t('challenges.receivedEnd')} />
          {!screen.hasNextPage && (
            <Button variant="plain" tone="destructive" full loading={decliningAll} onClick={refuseAll}>
              {t('challenges.refuseAll')}
            </Button>
          )}
        </div>
      )}
    </Screen>
  )
}
