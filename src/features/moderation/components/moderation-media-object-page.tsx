import {
  staffMediaDate,
  staffMediaDeletion,
  staffMediaFileName,
  staffMediaPlace,
  staffMediaSize,
  staffMediaTrace,
  staffMediaUnused,
  useDeleteStaffMedia,
  useStaffMediaObjectScreen,
  type StaffMediaPlace,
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
import { Avatar, BottomActions, Button, EmptyState, ListRow, Screen, SectionHeader, Skeleton } from '@/ui'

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

/** Un endroit où l'image s'affiche : il ouvre le dossier du joueur, ou le sujet. */
function Place({ last, ...place }: StaffMediaPlace & { last: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const { name, detail } = staffMediaPlace(place, t)
  const { player, topic } = place
  const to = player ? ROUTES.moderationPlayer(player.playerId) : topic ? ROUTES.myTopic(topic.topicId) : undefined
  return <ListRow label={name} sub={detail} control={to ? 'chevron' : 'none'} onClick={to ? () => void navigate(to) : undefined} last={last} />
}

/** Une image stockée (`moderation.md` § 7) : entière, puis où elle est utilisée, qui l'a envoyée et son fichier ; la supprimer en barre basse. */
export function ModerationMediaObjectPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const back = useBack(ROUTES.moderationMedia)
  const [params] = useSearchParams()
  const key = params.get('key') ?? ''
  const read = useStaffMediaObjectScreen(key)
  const remove = useDeleteStaffMedia(key)
  const image = read.data

  // La suppression quitte l'écran : le dialogue la porte. Il dit d'emblée ce qu'elle casse ; le serveur ne redemande un accord que si
  // l'image a été utilisée entre-temps.
  const confirm = (used: number) => {
    const { title, message, confirm: label } = staffMediaDeletion(used, image?.traces ?? [], t)
    const erase = () =>
      remove({ force: used > 0 }).then(
        (result) => (result === 'referenced' ? confirm(1) : back()),
        (error: unknown) => {
          toastError(error)
          throw error
        },
      )
    showDialog({
      title,
      message,
      tone: 'danger',
      icon: TrashIcon,
      actions: [
        { label, variant: 'filled', tone: 'destructive', onClick: erase },
        { label: t('topic.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })
  }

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
      <>
        {/* L'image entière, d'un bord à l'autre : jamais recadrée, c'est elle qu'on modère. */}
        <img src={image.url} alt={staffMediaFileName(image)} className="mt-2 block max-h-[300px] min-h-40 w-full flex-none object-contain" />
        <div className="grid gap-6 px-4 pt-6 pb-8">
          <section className="grid gap-3">
            <SectionHeader title={t('moderation.mediaUsedIn')} />
            <div className={CARD}>
              {image.places.map((place, index) => (
                <Place key={`${place.use}-${place.player?.playerId ?? place.topic?.topicId}`} {...place} last={index === image.places.length + image.traces.length - 1} />
              ))}
              {image.traces.map((trace, index) => {
                const { name, detail } = staffMediaTrace(trace, t)
                return <ListRow key={trace} label={name} sub={detail} control="none" last={index === image.traces.length - 1} />
              })}
              {staffMediaUnused(image) && <ListRow label={t('moderation.mediaNotUsed')} control="none" last />}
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
          <section className="grid gap-3">
            <SectionHeader title={t('moderation.mediaFile')} />
            <div className={CARD}>
              <ListRow label={t('moderation.mediaAdded')} control="value" value={staffMediaDate(image, language)} />
              <ListRow label={t('moderation.mediaSize')} control="value" value={staffMediaSize(image.sizeBytes, t, language)} />
              {image.origin === 'SEED' && <ListRow label={t('moderation.mediaAddedBy')} control="value" value={t('moderation.mediaJoutio')} />}
              <ListRow label={t('moderation.mediaName')} sub={staffMediaFileName(image)} control="none" truncate last />
            </div>
          </section>
        </div>
      </>
    )
  }

  return (
    <Screen
      back={t('moderation.media')}
      title={t('moderation.image')}
      onBack={back}
      bottomBar={
        image && (
          <BottomActions>
            <Button full size="L" variant="tinted" tone="destructive" icon={TrashIcon} onClick={() => confirm(image.places.length)}>
              {t('moderation.mediaDelete')}
            </Button>
          </BottomActions>
        )
      }
    >
      {content()}
    </Screen>
  )
}
