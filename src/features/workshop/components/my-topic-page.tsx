import {
  customizedTierCount,
  missingForPublication,
  useClearTopicBanner,
  useClearTopicPictogram,
  useDeleteTopic,
  usePublishTopic,
  useUnpublishTopic,
  useUpdateTopicBanner,
  useUpdateTopicCategory,
  useUpdateTopicPictogram,
  useWorkshopTopicScreen,
  workshopTopicName,
  type TopicAction,
} from '@joutio/client/workshop'
import { CrownSimpleIcon, FileDashedIcon, ImageIcon, ListChecksIcon, PencilSimpleIcon, ShieldCheckIcon, SquaresFourIcon, StickerIcon, TextAlignLeftIcon, TrashIcon, UsersThreeIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, EmptyState, ListRow, Notice, ParallaxScreen, Pill, ProgressBar, SectionHeader, Skeleton, tokens } from '@/ui'
import { useCreationQuota, useWorkshopCommand } from '../hooks/use-workshop'
import { FrozenNotice } from './frozen-notice'
import { LeaveTopicButton } from './leave-topic-button'
import { QuestionStatusIcon } from './question-status'
import { TopicImageSheet, UniverseSheet } from './workshop-sheets'
import { WriterTeam } from './writer-team'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

type Sheet = 'universe' | 'image' | 'pictogram'

/**
 * Mon sujet (`creation.md` § 1, `WorkshopTopicScreen`), comme le mobile : même page en brouillon et publié, sans bottom
 * nav. En-tête en parallaxe comme la Fiche sujet, statut (et rôle s'il n'est pas créateur) ; Sujet (nom FR/EN,
 * description, univers, vignette, pictogramme, titres) et Contenu (Questions, Équipe, Modération) ; en bas, l'avancement
 * « n / 7 » puis Publier, et Supprimer le brouillon, ou Repasser en brouillon. Chaque bouton suit les `actions` que le
 * serveur accorde au lecteur . Un rédacteur voit son rôle, Questions, le sort de ses
 * propres questions et l'équipe en lecture seule. Tout membre hors créateur peut quitter le sujet : le rédacteur depuis
 * la barre basse, l'administrateur en fin de page.
 */
export function MyTopicPage() {
  const t = useT()
  const navigate = useNavigate()
  const language = useLanguageStore((state) => state.language)
  const { topicId = '' } = useParams()
  const back = useBack(ROUTES.myTopics)
  const screen = useWorkshopTopicScreen(topicId)
  const data = screen.data
  const quota = useCreationQuota()
  const updateCategory = useUpdateTopicCategory()
  const updateBanner = useUpdateTopicBanner()
  const clearBanner = useClearTopicBanner()
  const updatePictogram = useUpdateTopicPictogram()
  const clearPictogram = useClearTopicPictogram()
  const publishTopic = usePublishTopic()
  const unpublishTopic = useUnpublishTopic()
  const deleteTopic = useDeleteTopic()
  const categorize = useWorkshopCommand({ error: 'workshop.categoryError' })
  const banner = useWorkshopCommand({ error: 'workshop.imageError' })
  const pictogram = useWorkshopCommand({ error: 'workshop.pictogramError' })
  const publish = useWorkshopCommand({ success: 'workshop.published', error: 'workshop.publishError' })
  const unpublish = useWorkshopCommand({ success: 'workshop.drafted', error: 'workshop.draftError' })
  const remove = useWorkshopCommand({ success: 'workshop.deleted', error: 'workshop.deleteError' })
  const [sheet, setSheet] = useState<Sheet>()
  const close = () => setSheet(undefined)
  const path = { topicId }

  if (!data)
    return (
      <div className="grid h-full content-start gap-3 p-4">
        {/* Un sujet supprimé se relit avant le départ de l'écran : ce qui est déjà lu reste affiché. */}
        {screen.isError && !screen.data ? (
          <EmptyState
            className="pt-16"
            icon={WarningCircleIcon}
            title={t('workshop.topicError')}
            description={t('workshop.topicErrorText')}
            action={
              <div className="grid gap-2">
                <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
                  {t('common.retry')}
                </Button>
                <Button variant="plain" tone="neutral" onClick={back}>
                  {t('pending.creation')}
                </Button>
              </div>
            }
          />
        ) : (
          <>
            <Skeleton shape="card" className="h-72" />
            <Skeleton shape="row" />
            <Skeleton shape="row" />
          </>
        )}
      </div>
    )

  const names = { fr: data.names.fr ?? '', en: data.names.en ?? '' }
  const name = workshopTopicName(data.names, language, t)
  const description = data.descriptions[language] || (data.descriptions.fr ?? '')
  const category = data.category
  const draft = data.status === 'DRAFT'
  const can = (action: TopicAction) => data.actions.includes(action)
  const manager = data.role === 'CREATOR' || data.role === 'ADMIN'
  const writer = data.role === 'WRITER'
  const own = data.ownQuestions
  // Gel (`creation.md` § 3) : les lignes du sujet restent visibles mais ne s'ouvrent plus.
  const editable = can('EDIT')
  const { playable } = data
  const missing = missingForPublication(data, t)
  // Nom et univers présents, seules les questions manquent : leur avancement le dit mieux qu'une phrase.
  const onlyQuestions = category !== null && Boolean(data.names.fr || data.names.en)
  const control = editable ? 'chevron' : 'none'

  const confirmUnpublish = () =>
    showDialog({
      icon: FileDashedIcon,
      title: t('workshop.unpublishTitle'),
      message: t('workshop.unpublishText'),
      actions: [
        { label: t('workshop.unpublish'), variant: 'filled', onClick: () => unpublish.run(() => unpublishTopic.mutateAsync({ path })) },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })
  const confirmDelete = () =>
    showDialog({
      tone: 'danger',
      icon: TrashIcon,
      title: t('workshop.deleteTitle', { name }),
      message: t(data.questions.count > 1 ? 'workshop.deleteTextMany' : 'workshop.deleteTextOne', { count: data.questions.count }),
      actions: [
        {
          label: t('workshop.delete'),
          variant: 'filled',
          tone: 'destructive',
          // Le dialog attend la réponse, puis l'écran se ferme.
          onClick: () => remove.leave(() => deleteTopic.mutateAsync({ path }), () => void navigate(ROUTES.myTopics, { replace: true })),
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  /** Un rédacteur n'a qu'une action sur le sujet, le quitter ; les autres membres publient ou repassent en brouillon. */
  const bottomBar = () => {
    if (writer && can('LEAVE')) return <LeaveTopicButton topicId={topicId} name={name} />
    if (!manager) return undefined
    if (draft) {
      // Tant qu'il manque quelque chose, ce qui manque remplace un bouton Publier inactif.
      const progress = onlyQuestions ? (
        <ProgressBar
          className="py-2"
          label={t('workshop.minimum', { count: playable.count, min: playable.minimum })}
          value={playable.minimum > 0 ? Math.min(100, (playable.count * 100) / playable.minimum) : 0}
        />
      ) : (
        <p className="jo-type-caption m-0 py-2 text-center text-pretty text-jo-muted">{t('workshop.missing', { items: missing.join(', ') })}</p>
      )
      return (
        <div className="grid gap-1">
          {missing.length === 0 ? (
            <Button full size="L" loading={publish.pending} disabled={!can('PUBLISH')} onClick={() => publish.run(() => publishTopic.mutateAsync({ path }))}>
              {t('workshop.publish')}
            </Button>
          ) : (
            progress
          )}
          {can('DELETE') && (
            <Button full variant="plain" tone="destructive" size="M" icon={TrashIcon} loading={remove.pending} onClick={confirmDelete}>
              {t('workshop.deleteDraft')}
            </Button>
          )}
        </div>
      )
    }
    if (!can('UNPUBLISH')) return undefined
    return (
      <Button full size="L" variant="gray" tone="neutral" icon={FileDashedIcon} loading={unpublish.pending} onClick={confirmUnpublish}>
        {t('workshop.unpublish')}
      </Button>
    )
  }

  return (
    <ParallaxScreen
      image={data.bannerUrl ?? undefined}
      title={name}
      eyebrow={category ? <Pill category={category}>{tokens.category[category].label}</Pill> : undefined}
      onBack={back}
      intro={
        <div className="flex justify-start gap-2">
          <Pill tone={draft ? 'neutral' : 'correct'}>{t(draft ? 'workshop.draft' : 'workshop.publishedStatus')}</Pill>
          {data.role && data.role !== 'CREATOR' && <Pill tone="neutral">{t(data.role === 'ADMIN' ? 'workshop.roleAdmin' : 'workshop.roleWriter')}</Pill>}
        </div>
      }
      bottomBar={bottomBar()}
      overlay={
        manager ? (
          <>
            <UniverseSheet
              open={sheet === 'universe'}
              value={category ?? ''}
              busy={categorize.pending}
              onClose={close}
              onChange={(next) => (next !== category ? categorize.confirm(() => updateCategory.mutateAsync({ path, body: { category: next } })) : undefined)}
            />
            <TopicImageSheet
              open={sheet === 'image'}
              title={t('workshop.thumbnail')}
              subtitle={t('workshop.optional')}
              hint={t('settings.bannerHint')}
              image={data.bannerUrl}
              busy={banner.pending}
              onClose={close}
              onChange={(url) => banner.run(() => (url ? updateBanner.mutateAsync({ path, body: { url } }) : clearBanner.mutateAsync({ path })), close)}
            />
            <TopicImageSheet
              open={sheet === 'pictogram'}
              title={t('workshop.pictogram')}
              subtitle={t('workshop.pictogramSub')}
              hint={t('workshop.pictogramHint')}
              image={data.pictogramUrl}
              png
              onClose={close}
              onChange={(url) => pictogram.run(() => (url ? updatePictogram.mutateAsync({ path, body: { url } }) : clearPictogram.mutateAsync({ path })), close)}
            />
          </>
        ) : undefined
      }
    >
      <div className="grid gap-6 px-4 pt-2 pb-8">
        {data.frozen && quota && <FrozenNotice quota={quota} />}
        {data.closed && <Notice tone="error" title={t('workshop.closedTitle')} message={t('workshop.closedText', { reason: data.closedReason || '—' })} />}
        {writer && <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t('workshop.writerHint')}</p>}
        {manager && (
          <section className="grid gap-3">
            <SectionHeader title={t('workshop.topic')} />
            <div className={CARD}>
              <ListRow
                icon={PencilSimpleIcon}
                label={t('workshop.name')}
                control={control}
                disabled={!editable}
                value={name}
                sub={names.en ? `English : ${names.en}` : t('workshop.englishOptional')}
                onClick={editable ? () => void navigate(ROUTES.topicName(topicId)) : undefined}
              />
              <ListRow
                icon={TextAlignLeftIcon}
                label={t('workshop.description')}
                control={control}
                disabled={!editable}
                value={t(description ? 'settings.bannerEdit' : 'settings.bannerAdd')}
                sub={description || t('workshop.descriptionSub')}
                onClick={editable ? () => void navigate(ROUTES.topicDescription(topicId)) : undefined}
              />
              <ListRow icon={SquaresFourIcon} label={t('workshop.universe')} control={control} disabled={!editable} value={category ? tokens.category[category].label : t('workshop.universeEmpty')} onClick={() => setSheet('universe')} />
              <ListRow icon={ImageIcon} label={t('workshop.thumbnail')} control={control} disabled={!editable} value={t(data.bannerUrl ? 'settings.bannerEdit' : 'settings.bannerAdd')} onClick={() => setSheet('image')} />
              <ListRow icon={StickerIcon} label={t('workshop.pictogram')} control={control} disabled={!editable} value={t(data.pictogramUrl ? 'settings.bannerEdit' : 'settings.bannerAdd')} onClick={() => setSheet('pictogram')} />
              <ListRow
                icon={CrownSimpleIcon}
                label={t('workshop.titles')}
                sub={t('workshop.titlesSub')}
                control={control}
                disabled={!editable}
                value={`${customizedTierCount(data.titles)} / ${data.tiers.length}`}
                onClick={editable ? () => void navigate(ROUTES.topicTitles(topicId)) : undefined}
                last
              />
            </div>
          </section>
        )}
        <section className="grid gap-3">
          <SectionHeader title={t('workshop.content')} />
          <div className={CARD}>
            <ListRow
              icon={ListChecksIcon}
              label={t('workshop.questions')}
              control="chevron"
              value={draft ? `${playable.count} / ${playable.minimum}` : String(data.questions.count)}
              onClick={() => void navigate(ROUTES.topicQuestions(topicId))}
              last={!manager}
            />
            {/* Un rédacteur propose des questions : ni équipe ni modération. */}
            {manager && <ListRow icon={UsersThreeIcon} label={t('workshop.team')} control="chevron" value={String(data.members.length)} onClick={() => void navigate(ROUTES.topicTeam(topicId))} />}
            {manager && <ListRow icon={ShieldCheckIcon} label={t('workshop.moderation')} control="chevron" badge={data.moderationTodo} onClick={() => void navigate(ROUTES.topicModeration(topicId))} last />}
          </div>
        </section>
        {writer && own && (
          <section className="grid gap-3">
            <SectionHeader title={t('workshop.myQuestions')} />
            <div className={CARD}>
              {(
                [
                  { status: 'PENDING', label: 'workshop.myPending', count: own.pending },
                  { status: 'APPROVED', label: 'workshop.myApproved', count: own.approved },
                  { status: 'REJECTED', label: 'workshop.myRejected', count: own.rejected },
                ] as const
              ).map((row, index) => (
                <ListRow
                  key={row.status}
                  leading={<QuestionStatusIcon status={row.status} />}
                  label={t(row.label)}
                  control="chevron"
                  value={String(row.count)}
                  onClick={() => void navigate(`${ROUTES.topicQuestions(topicId)}?status=${row.status}`)}
                  last={index === 2}
                />
              ))}
            </div>
          </section>
        )}
        {writer && <WriterTeam members={data.members} />}
        {!writer && can('LEAVE') && <LeaveTopicButton topicId={topicId} name={name} />}
      </div>
    </ParallaxScreen>
  )
}
