import { useSessionScreen } from '@joutio/client/account'
import { contentOfPages } from '@joutio/client/core'
import { useWorkshopQuestionsScreen, useWorkshopTopicScreen, type QuestionStatus, type WorkshopQuestionFilters, type WorkshopQuestionRow, workshopTopicName } from '@joutio/client/workshop'
import { ListChecksIcon, MagnifyingGlassIcon, PlusIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT, type MessageKey, type Translator } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useSearchQuery } from '@/shared/use-search-query'
import { Button, EmptyState, FeedFooter, FloatingButton, ListRow, ListSummary, MobileSheet, Notice, ProgressBar, RadioGroup, Screen, SectionHeader, Skeleton } from '@/ui'
import { useCreationQuota } from '../hooks/use-workshop'
import { questionsLabel, reportsLabel, STATUS_LABEL } from '../lib/labels'
import { FrozenNotice } from './frozen-notice'
import { QuestionStatusIcon } from './question-status'
import { errorText } from '@/shared/error'

const PAGE_SIZE = 10

type QuestionSort = NonNullable<WorkshopQuestionFilters['sort']>
type StatusFilter = 'ALL' | QuestionStatus
type TranslationFilter = 'ALL' | 'TRANSLATED' | 'UNTRANSLATED'
type ImageFilter = 'ALL' | 'WITH' | 'WITHOUT'

/** « Plus signalées » n'existe qu'une fois publié. */
const SORTS: readonly { value: QuestionSort; label: MessageKey }[] = [
  { value: 'RECENT', label: 'workshop.sortRecent' },
  { value: 'MOST_REPORTED', label: 'workshop.sortReported' },
  { value: 'OLDEST', label: 'workshop.sortOldest' },
  { value: 'ALPHABETICAL', label: 'workshop.sortAlpha' },
]
/** « Tous les statuts » montre aussi les archivées, reconnaissables à leur pastille. */
const STATUSES: readonly StatusFilter[] = ['ALL', 'APPROVED', 'PENDING', 'REJECTED', 'SUSPENDED', 'ARCHIVED']
const TRANSLATIONS: readonly { value: TranslationFilter; label: MessageKey }[] = [
  { value: 'ALL', label: 'workshop.translationAll' },
  { value: 'TRANSLATED', label: 'workshop.translated' },
  { value: 'UNTRANSLATED', label: 'workshop.untranslated' },
]
const IMAGES: readonly { value: ImageFilter; label: MessageKey }[] = [
  { value: 'ALL', label: 'workshop.imageAll' },
  { value: 'WITH', label: 'workshop.withImage' },
  { value: 'WITHOUT', label: 'workshop.withoutImage' },
]

/** Sous-ligne : statut, signalements ouverts, traduction. */
const questionSub = (question: WorkshopQuestionRow, t: Translator) =>
  [
    t(STATUS_LABEL[question.status]),
    ...(question.openReports > 0 ? [reportsLabel(t, question.openReports)] : []),
    t(question.translated ? 'workshop.translatedLower' : 'workshop.untranslatedLower'),
  ].join(' · ')

function Options<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <section className="grid gap-3">
      <SectionHeader title={label} />
      <RadioGroup label={label} className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {options.map((option, index) => (
          <ListRow key={option.value} label={option.label} control="radio" on={value === option.value} onToggle={() => onChange(option.value)} last={index === options.length - 1} />
        ))}
      </RadioGroup>
    </section>
  )
}

/**
 * Questions (`creation.md` § 1, `WorkshopQuestionsScreen`), comme le mobile : même page en brouillon et publié.
 * Recherche dans la barre et « Trier et filtrer », jugés par le serveur ; repère du plafond une fois publié ;
 * total et tri ; 10 par page, retour à la première à chaque recherche ou filtre.
 */
export function QuestionsPage() {
  const t = useT()
  const navigate = useNavigate()
  const language = useLanguageStore((state) => state.language)
  const { topicId = '' } = useParams()
  const back = useBack(ROUTES.myTopic(topicId))
  const topic = useWorkshopTopicScreen(topicId).data
  const quota = useCreationQuota()
  const [query, setQuery, q] = useSearchQuery({ delay: 250 })
  // Mon sujet ouvre la liste d'un rédacteur déjà filtrée sur un statut.
  const [params] = useSearchParams()
  const [status, setStatus] = useState<StatusFilter>(() => STATUSES.find((value) => value === params.get('status')) ?? 'ALL')
  const [translation, setTranslation] = useState<TranslationFilter>('ALL')
  const [image, setImage] = useState<ImageFilter>('ALL')
  const [sort, setSort] = useState<QuestionSort>('RECENT')
  const [filterOpen, setFilterOpen] = useState(false)
  const list = useWorkshopQuestionsScreen(topicId, {
    q: q || undefined,
    status: status === 'ALL' ? undefined : status,
    translated: translation === 'ALL' ? undefined : translation === 'TRANSLATED',
    illustrated: image === 'ALL' ? undefined : image === 'WITH',
    sort,
    size: PAGE_SIZE,
  })
  const first = list.data?.pages[0]
  const questions = useMemo(() => contentOfPages(list.data?.pages, (page) => page.page), [list.data])
  const total = first?.page.totalElements ?? 0
  const draft = (first?.status ?? 'DRAFT') === 'DRAFT'
  const ceiling = first?.questions ?? { count: 0, max: 0 }
  const staff = useSessionScreen().data?.staff ?? false
  // Au plafond de Premium, l'ajout se désactive ; sans Premium, le refus du serveur ouvre la feuille Premium. Le staff n'a pas de plafond.
  const atCeiling = !staff && quota?.premium === true && ceiling.max > 0 && ceiling.count >= ceiling.max
  const canAdd = first?.actions.includes('ADD_QUESTION') === true && !atCeiling
  const activeFilters = Number(status !== 'ALL') + Number(translation !== 'ALL') + Number(image !== 'ALL')
  const searching = q !== '' || activeFilters > 0
  const shown = questionsLabel(t, total)
  const name = topic ? workshopTopicName(topic.names, language, t) : undefined
  const reset = () => {
    setStatus('ALL')
    setTranslation('ALL')
    setImage('ALL')
    setSort('RECENT')
  }
  const add = () => void navigate(ROUTES.questionEditor(topicId))

  return (
    <Screen
      floating={
        first && (
          <FloatingButton icon={PlusIcon} disabled={!canAdd} onClick={add}>
            {t('workshop.addQuestion')}
          </FloatingButton>
        )
      }
      back={t('workshop.topic')}
      title={t('workshop.questions')}
      subtitle={name}
      onBack={back}
      overlay={
        <MobileSheet
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          title={t('workshop.sortAndFilter')}
          action={
            <Button variant="plain" size="S" onClick={reset}>
              {t('workshop.reset')}
            </Button>
          }
          footer={
            <Button full onClick={() => setFilterOpen(false)}>
              {t('workshop.show', { shown })}
            </Button>
          }
        >
          <div className="grid gap-6">
            <Options label={t('topics.sortBy')} options={SORTS.filter((option) => !draft || option.value !== 'MOST_REPORTED').map((option) => ({ value: option.value, label: t(option.label) }))} value={sort} onChange={setSort} />
            <Options label={t('workshop.status')} options={STATUSES.map((value) => ({ value, label: t(value === 'ALL' ? 'workshop.statusAll' : STATUS_LABEL[value]) }))} value={status} onChange={setStatus} />
            <Options label={t('workshop.translation')} options={TRANSLATIONS.map((option) => ({ value: option.value, label: t(option.label) }))} value={translation} onChange={setTranslation} />
            <Options label={t('workshop.image')} options={IMAGES.map((option) => ({ value: option.value, label: t(option.label) }))} value={image} onChange={setImage} />
          </div>
        </MobileSheet>
      }
      search={
        // Une recherche en cours garde sa barre, même le temps d'une lecture.
        total > 0 || searching || query !== ''
          ? { value: query, onChange: setQuery, placeholder: t('workshop.searchQuestion'), label: t('workshop.searchQuestion'), filter: { label: t('workshop.sortAndFilter'), badge: activeFilters, onClick: () => setFilterOpen(true) } }
          : undefined
      }
    >
      <div className="grid gap-3 px-4 pt-1 pb-8">
        {list.isPending ? (
          [0, 1, 2, 3].map((index) => <Skeleton key={index} shape="row" />)
        ) : !first ? (
          <EmptyState
            icon={WarningCircleIcon}
            title={t('workshop.questionsError')}
            description={errorText(list.error)}
            action={
              <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : (
          <>
            {/* Brouillon : l'avancement vers la publication est sur Mon sujet. */}
            {!draft && ceiling.max > 0 && <ProgressBar label={t('workshop.ceiling', { count: ceiling.count, max: ceiling.max })} value={Math.min(100, (ceiling.count * 100) / ceiling.max)} />}
            {topic?.frozen && quota && <FrozenNotice quota={quota} />}
            {atCeiling && <Notice tone="info" title={t('workshop.fullTitle')} message={t('workshop.fullText', { max: ceiling.max })} />}
            {/* Toujours visible, même sans résultat : un filtre actif ne se cache jamais. */}
            {(total > 0 || searching) && (
              <ListSummary count={shown} sort={t(SORTS.find((option) => option.value === sort)?.label ?? 'workshop.sortRecent')} filters={activeFilters} onSort={() => setFilterOpen(true)} />
            )}
            {questions.length === 0 ? (
              searching ? (
                <EmptyState
                  icon={MagnifyingGlassIcon}
                  title={t('workshop.noQuestionFound')}
                  description={t('workshop.noQuestionFoundText')}
                  action={
                    <Button
                      full
                      onClick={() => {
                        setQuery('')
                        reset()
                      }}
                    >
                      {t('workshop.showAll')}
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={ListChecksIcon}
                  title={t('workshop.noQuestion')}
                  description={quota ? t('workshop.noQuestionText', { min: quota.minimumPlayableQuestions }) : undefined}
                />
              )
            ) : (
              <>
                <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
                  {questions.map((question, index) => (
                    <ListRow
                      key={question.questionId}
                      leading={<QuestionStatusIcon status={question.status} />}
                      label={question.text}
                      sub={questionSub(question, t)}
                      control="chevron"
                      onClick={() => void navigate(ROUTES.questionEditor(topicId, question.questionId))}
                      last={index === questions.length - 1}
                    />
                  ))}
                </div>
                <FeedFooter {...feedFooterProps(list, (page) => page.page)} endLabel={t('workshop.questionsEnd')} />
              </>
            )}
          </>
        )}
      </div>
    </Screen>
  )
}
