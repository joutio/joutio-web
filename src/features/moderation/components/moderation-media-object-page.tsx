import { staffMediaDate, staffMediaFileName, staffMediaOriginLabel, staffMediaSize, useStaffMediaObjectScreen, type StaffMediaUploader } from '@joutio/client/moderation'
import { UserIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Avatar, Button, EmptyState, ListRow, Screen, SectionHeader, Skeleton } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

function Uploader({ playerId, player, last }: StaffMediaUploader & { last: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const src = usePlayerAvatar(player ?? undefined)
  if (!player) return <ListRow icon={UserIcon} label={t('moderation.reporterDeleted')} control="none" last={last} />
  return (
    <ListRow
      leading={<Avatar name={player.pseudonym} src={src} size="sm" decorative />}
      label={player.pseudonym}
      onClick={() => void navigate(ROUTES.moderationPlayer(playerId))}
      last={last}
    />
  )
}

/** Une image stockée (`moderation.md` § 7) : entière, puis ce qu'on en sait et qui l'a envoyée. */
export function ModerationMediaObjectPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const back = useBack(ROUTES.moderationMedia)
  const [params] = useSearchParams()
  const read = useStaffMediaObjectScreen(params.get('key') ?? '')
  const image = read.data

  const content = () => {
    if (read.isError)
      return (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.mediaFileError')}
          description={errorText(read.error)}
          action={
            <Button loading={read.isRefetching} onClick={() => void read.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (!image)
      return (
        <div className="grid gap-3 px-4 pt-2" aria-label={t('common.loading')}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} shape="row" />
          ))}
        </div>
      )
    return (
      <div className="grid gap-8 px-4 pt-2 pb-8">
        <div className={`${CARD} grid place-items-center`}>
          <img src={image.url} alt={staffMediaFileName(image)} className="block max-h-96 min-h-40 w-full object-contain" />
        </div>
        <section className="grid gap-3">
          <SectionHeader title={t('moderation.mediaFile')} />
          <div className={CARD}>
            <ListRow label={t('moderation.mediaName')} sub={staffMediaFileName(image)} control="none" />
            <ListRow label={t('moderation.mediaOrigin')} control="value" value={staffMediaOriginLabel(image, t)} />
            <ListRow label={t('moderation.mediaSize')} control="value" value={staffMediaSize(image.sizeBytes, t, language)} />
            <ListRow label={t('moderation.mediaAdded')} control="value" value={staffMediaDate(image, language)} />
            <ListRow label={t('moderation.mediaViews')} control="value" value={String(image.shown)} last />
          </div>
        </section>
        {image.uploaders.length > 0 && (
          <section className="grid gap-3">
            <SectionHeader title={t('moderation.mediaSentBy')} />
            <div className={CARD}>
              {image.uploaders.map((uploader, index) => (
                <Uploader key={uploader.playerId} {...uploader} last={index === image.uploaders.length - 1} />
              ))}
            </div>
          </section>
        )}
      </div>
    )
  }

  return (
    <Screen back={t('moderation.media')} title={t('moderation.image')} onBack={back}>
      {content()}
    </Screen>
  )
}
