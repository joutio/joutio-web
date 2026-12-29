import {
  staffMediaDate,
  staffMediaFileName,
  staffMediaOriginLabel,
  staffMediaSize,
  useDeleteStaffMedia,
  useStaffMediaObjectScreen,
  type StaffMediaUploader,
} from '@joutio/client/moderation'
import { TrashIcon, UserIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { showDialog } from '@/shared/dialog'
import { errorText, toastError } from '@/shared/error'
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

/** Une image stockée (`moderation.md` § 7) : entière, puis ce qu'on en sait et qui l'a envoyée ; la supprimer en barre basse. */
export function ModerationMediaObjectPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const back = useBack(ROUTES.moderationMedia)
  const [params] = useSearchParams()
  const key = params.get('key') ?? ''
  const read = useStaffMediaObjectScreen(key)
  const remove = useDeleteStaffMedia(key)
  const image = read.data

  // La suppression quitte l'écran : le dialogue la porte. Refusée parce que l'image s'affiche, un second accord est demandé.
  const erase = (force: boolean, shown: number): Promise<void> =>
    remove({ force }).then(
      (result) => (result === 'referenced' ? confirmShown(shown) : back()),
      (error: unknown) => {
        toastError(error)
        throw error
      },
    )
  const cancel = { label: t('topic.cancel'), variant: 'plain', tone: 'neutral' } as const
  const confirmShown = (shown: number) =>
    showDialog({
      title: t('moderation.mediaDeleteShownTitle'),
      message: shown > 1 ? t('moderation.mediaDeleteShownMany', { count: shown }) : t('moderation.mediaDeleteShownOne'),
      tone: 'danger',
      icon: WarningCircleIcon,
      actions: [{ label: t('moderation.mediaDeleteAnyway'), variant: 'filled', tone: 'destructive', onClick: () => erase(true, shown) }, cancel],
    })
  const confirm = (shown: number) =>
    showDialog({
      title: t('moderation.mediaDeleteTitle'),
      message: t('moderation.mediaDeleteText'),
      tone: 'danger',
      icon: TrashIcon,
      actions: [{ label: t('moderation.mediaDelete'), variant: 'filled', tone: 'destructive', onClick: () => erase(false, shown) }, cancel],
    })

  const content = () => {
    // L'image lue reste à l'écran : sa suppression la fait relire avant le retour.
    if (read.isError && !image)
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
            <ListRow label={t('moderation.mediaName')} sub={staffMediaFileName(image)} control="none" truncate />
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
    <Screen
      back={t('moderation.media')}
      title={t('moderation.image')}
      onBack={back}
      bottomBar={
        image && (
          <div className="px-4 py-2">
            <Button full size="L" variant="tinted" tone="destructive" icon={TrashIcon} onClick={() => confirm(image.shown)}>
              {t('moderation.mediaDelete')}
            </Button>
          </div>
        )
      }
    >
      {content()}
    </Screen>
  )
}
