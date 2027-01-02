import { contentOfPages } from '@joutio/client/core'
import { staffMediaCount, staffMediaSize, staffStorage, useStaffMediaStats, useStaffMediaUsageScreen, type StaffMediaUsage } from '@joutio/client/moderation'
import { UserIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, EmptyState, FeedFooter, ListRow, Notice, PlayerRow, Screen, SectionHeader, Skeleton } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

function Usage({ usage: { playerId, player, images, bytes }, last }: { usage: StaffMediaUsage; last: boolean }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const src = usePlayerAvatar(player ?? undefined)
  const sub = staffMediaCount(images, t, language)
  const size = staffMediaSize(bytes, t, language)
  if (!player) return <ListRow icon={UserIcon} label={t('moderation.reporterDeleted')} sub={sub} control="value" value={size} last={last} />
  return <PlayerRow name={player.pseudonym} premium={player.premium} src={src} sub={sub} trail={size} chevron last={last} onClick={() => void navigate(ROUTES.moderationPlayer(playerId))} />
}

/** Modération › Stockage (`design/specs/screens/moderation.md` § 7) : ce qui occupe la place, par origine, puis par joueur. */
export function ModerationStoragePage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const back = useBack(ROUTES.moderation)
  const stats = useStaffMediaStats()
  const usage = useStaffMediaUsageScreen()
  // Un envoi entre deux pages décale la suivante : une seule ligne par joueur.
  const players = useMemo(() => [...new Map(contentOfPages(usage.data?.pages, (page) => page).map((item) => [item.playerId, item])).values()], [usage.data])
  // Un échec de chargement ou de rafraîchissement remplace la page ; seul l'échec de la page suivante la garde.
  const failed = stats.isError ? stats : usage.isError && !usage.isFetchNextPageError ? usage : undefined

  const content = () => {
    if (failed)
      return (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.storageError')}
          description={errorText(failed.error)}
          action={
            <Button
              loading={stats.isRefetching || usage.isRefetching}
              onClick={() => {
                void stats.refetch()
                void usage.refetch()
              }}
            >
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (!stats.data || usage.isPending)
      return (
        <div className="grid gap-3 px-4 pt-2" aria-label={t('common.loading')}>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} shape="row" />
          ))}
        </div>
      )
    const { origins, total, purge } = staffStorage(stats.data, t, language)
    return (
      <div className="grid gap-6 px-4 pt-2 pb-8">
        {stats.data.truncated && <Notice tone="warning" title={t('moderation.storageTruncated')} message={t('moderation.storageTruncatedText')} />}
        <div className={CARD}>
          {origins.map(({ origin, label, images, size }) => (
            <ListRow key={origin} label={label} sub={images} control="value" value={size} />
          ))}
          <ListRow label={t('moderation.storageTotal')} sub={total.images} control="value" value={total.size} strong last />
        </div>
        {purge && (
          <div className={CARD}>
            <ListRow label={t('moderation.storageToPurge')} sub={purge} control="chevron" onClick={() => void navigate(ROUTES.moderationMedia)} last />
          </div>
        )}
        {players.length > 0 && (
          <section className="grid gap-3">
            <SectionHeader title={t('moderation.storageByPlayer')} />
            <div className={CARD}>
              {players.map((item, index) => (
                <Usage key={item.playerId} usage={item} last={index === players.length - 1} />
              ))}
            </div>
            <FeedFooter {...feedFooterProps(usage, (page) => page)} endLabel={t('moderation.storageEnd')} />
          </section>
        )}
      </div>
    )
  }

  return (
    <Screen back={t('moderation.title')} title={t('moderation.storage')} onBack={back}>
      {content()}
    </Screen>
  )
}
