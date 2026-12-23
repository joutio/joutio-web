import {
  changedTitleLanguages,
  customizedTierCount,
  tierTitlesOf,
  useClearTopicBanner,
  useClearTopicDescription,
  useClearTopicPictogram,
  useDeleteTopic,
  usePublishTopic,
  useUnpublishTopic,
  useUpdateTopicBanner,
  useUpdateTopicCategory,
  useUpdateTopicDescription,
  useUpdateTopicName,
  useUpdateTopicPictogram,
  useUpdateTopicTitles,
  useWorkshopTopicScreen,
  type Localized,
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
import { DescriptionSheet, LocalizedFieldSheet, TopicImageSheet, TopicTitlesSheet, UniverseSheet } from './workshop-sheets'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

type Sheet = 'name' | 'description' | 'universe' | 'image' | 'pictogram' | 'titles'

/**
 * Mon sujet (`creation.md` § 1, `WorkshopTopicScreen`), comme le mobile : même page en brouillon et publié, sans bottom
 * nav. En-tête en parallaxe comme la Fiche sujet, statut (et rôle s'il n'est pas créateur) ; Sujet (nom FR/EN,
 * description, univers, vignette, pictogramme, titres) et Contenu (Questions, Équipe, Modération) ; en bas, l'avancement
 * « n / 7 » puis Publier, et Supprimer le brouillon, ou Repasser en brouillon. Chaque bouton suit les `actions` que le
 * serveur accorde au lecteur ; un rédacteur ne voit que Questions.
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
  const updateName = useUpdateTopicName()
  const updateDescription = useUpdateTopicDescription()
  const clearDescription = useClearTopicDescription()
  const updateCategory = useUpdateTopicCategory()
  const updateBanner = useUpdateTopicBanner()
  const clearBanner = useClearTopicBanner()
  const updatePictogram = useUpdateTopicPictogram()
  const clearPictogram = useClearTopicPictogram()
  const updateTitles = useUpdateTopicTitles()
  const publishTopic = usePublishTopic()
  const unpublishTopic = useUnpublishTopic()
  const deleteTopic = useDeleteTopic()
  const rename = useWorkshopCommand({ error: 'workshop.nameError' })
  const describe = useWorkshopCommand({ error: 'workshop.descriptionError' })
  const categorize = useWorkshopCommand({ error: 'workshop.categoryError' })
  const banner = useWorkshopCommand({ error: 'workshop.imageError' })
  const pictogram = useWorkshopCommand({ error: 'workshop.pictogramError' })
  const titlesCommand = useWorkshopCommand({ success: 'workshop.titlesSaved', error: 'workshop.titlesError' })
  const publish = useWorkshopCommand({ success: 'workshop.published', error: 'workshop.publishError', description: 'workshop.publishErrorText' })
  const unpublish = useWorkshopCommand({ success: 'workshop.drafted', error: 'workshop.draftError' })
  const remove = useWorkshopCommand({ success: 'workshop.deleted', error: 'workshop.deleteError' })
  const [sheet, setSheet] = useState<Sheet>()
  // Chaque feuille de saisie repart des valeurs enregistrées à son ouverture.
  const [sheetKey, setSheetKey] = useState(0)
  const open = (next: Sheet) => {
    setSheetKey((key) => key + 1)
    setSheet(next)
  }
  const close = () => setSheet(undefined)
  const path = { topicId }

  if (!data)
    return (
      <div className="grid h-full content-start gap-3 p-4">
        {screen.isError ? (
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

  const names: Localized = { fr: data.names.fr ?? '', en: data.names.en ?? '' }
  const name = data.names[language] || names.fr
  const descriptions: Localized = { fr: data.descriptions.fr ?? '', en: data.descriptions.en ?? '' }
  const description = data.descriptions[language] || descriptions.fr
  const category = data.category
  const draft = data.status === 'DRAFT'
  const can = (action: TopicAction) => data.actions.includes(action)
  const manager = data.role === 'CREATOR' || data.role === 'ADMIN'
  // Gel (`creation.md` § 3) : les lignes du sujet restent visibles mais ne s'ouvrent plus.
  const editable = can('EDIT')
  const { playable } = data
  const ready = playable.count >= playable.minimum
  const control = editable ? 'chevron' : 'none'

  const confirmUnpublish = () =>
    showDialog({
      sheet: true,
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
      sheet: true,
      tone: 'danger',
      icon: TrashIcon,
      title: t('workshop.deleteTitle', { name }),
      message: t(data.questions.count > 1 ? 'workshop.deleteTextMany' : 'workshop.deleteTextOne', { count: data.questions.count }),
      actions: [
        {
          label: t('workshop.delete'),
          variant: 'filled',
          tone: 'destructive',
          // Sortie d'écran dès l'appel : le sujet disparaît de Mes sujets à son signal.
          onClick: () => {
            remove.run(() => deleteTopic.mutateAsync({ path }))
            void navigate(ROUTES.myTopics, { replace: true })
          },
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <ParallaxScreen
      barTitleStart
      image={data.bannerUrl ?? undefined}
      title={name}
      eyebrow={<Pill category={category}>{tokens.category[category].label}</Pill>}
      onBack={back}
      intro={
        <div className="flex justify-start gap-2">
          <Pill tone={draft ? 'neutral' : 'correct'}>{t(draft ? 'workshop.draft' : 'workshop.publishedStatus')}</Pill>
          {data.role && data.role !== 'CREATOR' && <Pill tone="neutral">{t(data.role === 'ADMIN' ? 'workshop.roleAdmin' : 'workshop.roleWriter')}</Pill>}
        </div>
      }
      bottomBar={
        !manager ? undefined : draft ? (
          <div className="grid gap-1">
            {/* Tant que le minimum manque, l'avancement remplace un bouton Publier inactif. */}
            {ready ? (
              <Button full size="L" loading={publish.pending} disabled={!can('PUBLISH')} onClick={() => publish.run(() => publishTopic.mutateAsync({ path }))}>
                {t('workshop.publish')}
              </Button>
            ) : (
              <ProgressBar
                className="py-2"
                label={t('workshop.minimum', { count: playable.count, min: playable.minimum })}
                value={playable.minimum > 0 ? Math.min(100, (playable.count * 100) / playable.minimum) : 0}
              />
            )}
            {can('DELETE') && (
              <Button full variant="plain" tone="destructive" size="M" icon={TrashIcon} loading={remove.pending} onClick={confirmDelete}>
                {t('workshop.deleteDraft')}
              </Button>
            )}
          </div>
        ) : !can('UNPUBLISH') ? undefined : (
          <Button full size="L" variant="gray" tone="neutral" icon={FileDashedIcon} loading={unpublish.pending} onClick={confirmUnpublish}>
            {t('workshop.unpublish')}
          </Button>
        )
      }
      overlay={
        manager ? (
          <>
            <LocalizedFieldSheet
              key={`name-${sheetKey}`}
              open={sheet === 'name'}
              title={t('workshop.name')}
              label={t('workshop.name')}
              initial={names}
              placeholder={{ fr: t('workshop.namePlaceholder'), en: 'For example, Loire Valley castles' }}
              saving={rename.pending}
              onClose={close}
              onSave={(next) => {
                // Une action par langue modifiée (l'anglais vide reste tel quel) ; la feuille se ferme quand toutes sont acceptées.
                const changed = (['fr', 'en'] as const).filter((code) => next[code] !== '' && next[code] !== names[code])
                if (changed.length === 0) return close()
                rename.run(() => Promise.all(changed.map((code) => updateName.mutateAsync({ path: { topicId, language: code }, body: { name: next[code] } }))), close)
              }}
            />
            <DescriptionSheet
              key={`description-${sheetKey}`}
              open={sheet === 'description'}
              initial={descriptions}
              saving={describe.pending}
              onClose={close}
              onSave={(changes) => {
                if (changes.length === 0) return close()
                // Une action par langue modifiée (vide : la description de la langue est effacée).
                describe.run(
                  () =>
                    Promise.all(
                      changes.map(({ language: code, description: text }) =>
                        text === null
                          ? clearDescription.mutateAsync({ path: { topicId, language: code } })
                          : updateDescription.mutateAsync({ path: { topicId, language: code }, body: { description: text } }),
                      ),
                    ),
                  close,
                )
              }}
            />
            <UniverseSheet
              open={sheet === 'universe'}
              value={category}
              onClose={close}
              onChange={(next) => next !== category && categorize.run(() => updateCategory.mutateAsync({ path, body: { category: next } }))}
            />
            <TopicImageSheet
              open={sheet === 'image'}
              title={t('workshop.thumbnail')}
              subtitle={t('workshop.optional')}
              hint={t('settings.bannerHint')}
              image={data.bannerUrl}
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
            <TopicTitlesSheet
              key={`titles-${sheetKey}`}
              open={sheet === 'titles'}
              topicName={name}
              titles={data.titles}
              tiers={data.tiers}
              saving={titlesCommand.pending}
              onClose={close}
              onSave={(next) =>
                // Une action par langue modifiée (vide : les titres de la langue sont retirés) ; la feuille se ferme quand
                // toutes sont acceptées.
                titlesCommand.run(
                  () =>
                    Promise.all(
                      changedTitleLanguages(data.titles, next).map((code) =>
                        updateTitles.mutateAsync({ path: { topicId, language: code }, body: { titles: tierTitlesOf(next, code) } }),
                      ),
                    ),
                  close,
                )
              }
            />
          </>
        ) : undefined
      }
    >
      <div className="grid gap-6 px-4 pt-2 pb-8">
        {data.frozen && quota && <FrozenNotice quota={quota} />}
        {data.closed && <Notice tone="error" title={t('workshop.closedTitle')} message={t('workshop.closedText', { reason: data.closedReason || '—' })} />}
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
                onClick={() => open('name')}
              />
              <ListRow
                icon={TextAlignLeftIcon}
                label={t('workshop.description')}
                control={control}
                disabled={!editable}
                value={t(description ? 'settings.bannerEdit' : 'settings.bannerAdd')}
                sub={description || t('workshop.descriptionSub')}
                onClick={() => open('description')}
              />
              <ListRow icon={SquaresFourIcon} label={t('workshop.universe')} control={control} disabled={!editable} value={tokens.category[category].label} onClick={() => open('universe')} />
              <ListRow icon={ImageIcon} label={t('workshop.thumbnail')} control={control} disabled={!editable} value={t(data.bannerUrl ? 'settings.bannerEdit' : 'settings.bannerAdd')} onClick={() => open('image')} />
              <ListRow icon={StickerIcon} label={t('workshop.pictogram')} control={control} disabled={!editable} value={t(data.pictogramUrl ? 'settings.bannerEdit' : 'settings.bannerAdd')} onClick={() => open('pictogram')} />
              <ListRow
                icon={CrownSimpleIcon}
                label={t('workshop.titles')}
                sub={t('workshop.titlesSub')}
                control={control}
                disabled={!editable}
                value={`${customizedTierCount(data.titles)} / ${data.tiers.length}`}
                onClick={() => open('titles')}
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
      </div>
    </ParallaxScreen>
  )
}
