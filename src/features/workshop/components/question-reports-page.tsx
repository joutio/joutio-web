import { QUESTION_CHOICES, type QuestionChoice } from '@joutio/client/game'
import { useCloseQuestionReports, useQuestionReportsScreen, type OpenReportItem, type QuestionReportsScreen, type WorkshopQuestionView } from '@joutio/client/workshop'
import { CheckCircleIcon, ClockCounterClockwiseIcon, PencilSimpleIcon, ProhibitIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT, type Translator } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, cn, DetentSheet, EmptyState, MobileTopBar, Pill, QuestionBlock, Screen, Segmented, Skeleton, TabsScrollView, type Detent } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'
import { REASON_LABEL } from '../lib/labels'
import { errorText } from '@/shared/error'

type Version = 'current' | 'reported'

/** Pages lues de part et d'autre de la question affichée ; les autres attendent leur tour (squelette). */
const NEIGHBOURS = 1

const LANGUAGE_NAME = { fr: 'Français', en: 'English' } as const

/** « 28 oct. » dans la langue de l'app. */
const shortDate = (value: string, language: string) => new Date(value).toLocaleDateString(language, { day: 'numeric', month: 'short' })

/** Réponses dans l'ordre A–D, la bonne marquée, sans interaction (`QuestionBlock` du duel). */
const answersOf = (question: WorkshopQuestionView, correct: QuestionChoice) =>
  QUESTION_CHOICES.map((choice) => ({ label: question.answers[choice] ?? '', state: choice === correct ? ('correct' as const) : ('rest' as const) }))

/** Historique en une ligne, à la place d'une liste de signalements clos (« Déjà signalée 2 fois · corrigée le 28 oct. »). */
function historyLine(history: QuestionReportsScreen['history'], open: boolean, t: Translator, language: string): string | undefined {
  if (!history) return undefined
  const outcome = t(history.lastOutcome === 'RESOLVED' ? 'workshop.historyResolved' : 'workshop.historyDismissed', { date: shortDate(history.lastReviewedAt, language) })
  if (!open) return `${outcome.charAt(0).toUpperCase()}${outcome.slice(1)}`
  return t('workshop.historyCount', { count: history.closedCount, last: outcome })
}

function ReportCard({ report, highlighted }: { report: OpenReportItem; highlighted: boolean }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  return (
    <article className={cn('grid gap-2 rounded-jo-lg bg-jo-raised p-4', highlighted && 'ring-2 ring-jo-accent ring-inset')} aria-current={highlighted ? 'true' : undefined}>
      {highlighted && <span className="jo-type-caption font-semibold text-jo-accent-ink">{t('workshop.reportFromNotification')}</span>}
      <div className="flex flex-wrap gap-1.5">
        {report.reasons.map((reason) => (
          <Pill key={reason} tone="wrong">
            {t(REASON_LABEL[reason])}
          </Pill>
        ))}
      </div>
      {report.comment ? <p className="jo-type-body m-0 text-pretty">« {report.comment} »</p> : <p className="jo-type-callout m-0 text-jo-muted">{t('workshop.noComment')}</p>}
      <span className="jo-type-caption text-jo-muted">{`${LANGUAGE_NAME[report.language]} · ${shortDate(report.createdAt, language)}`}</span>
    </article>
  )
}

/** La question telle que les joueurs la voient : actuelle, ou telle que signalée (`reported`). */
function QuestionPage({ screen, version, peek }: { screen: QuestionReportsScreen; version: Version; peek: number }) {
  const t = useT()
  const shown = version === 'reported' && screen.reported ? screen.reported : { question: screen.question, correctAnswer: screen.correctAnswer }
  return (
    <div className="flex h-full flex-col gap-3 px-4 pt-2" style={{ paddingBottom: peek + 12 }}>
      <div className="flex items-center justify-between gap-2">
        <span className="jo-type-headline">{t('workshop.question')}</span>
        {screen.suspended ? (
          <Pill tone="suspended" icon={ProhibitIcon}>
            {t('workshop.suspended')}
          </Pill>
        ) : (
          <Pill tone="correct" icon={CheckCircleIcon}>
            {t('workshop.inPlay')}
          </Pill>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <QuestionBlock text={shown.question.text} image={shown.question.imageUrl ?? undefined} imageAlt={shown.question.imageAlt ?? ''} answers={answersOf(shown.question, shown.correctAnswer)} />
      </div>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="grid gap-3 px-4 pt-2">
      <Skeleton shape="card" className="h-64" />
      <Skeleton shape="row" />
    </div>
  )
}

/** Une page de la file : l'écran de sa question, lu quand elle est proche de la page affichée. */
function QueuePage({ topicId, questionId, version, peek }: { topicId: string; questionId: string; version: Version; peek: number }) {
  const screen = useQuestionReportsScreen(topicId, questionId).data
  if (!screen) return <PageSkeleton />
  return <QuestionPage screen={screen} version={version} peek={peek} />
}

/**
 * Signalements d'une question (`creation.md`, Signalements d'une question, `QuestionReportsScreen`), comme le mobile :
 * file de tri sans bottom nav. La question en plein écran, telle que les joueurs la voient (Actuelle / Signalée), et ses
 * signalements ouverts dans une feuille à crans ; on balaie entre les questions de la file (`queue`). Clore (confirmé)
 * écarte les signalements ouverts et passe à la suivante ; Modifier ouvre l'éditeur, qui les clôt à l'enregistrement.
 * Depuis une notification (`?highlight=`) : feuille au cran `half`, signalement cerclé.
 */
export function QuestionReportsPage() {
  const t = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const language = useLanguageStore((state) => state.language)
  const { topicId = '', questionId = '' } = useParams()
  const [params] = useSearchParams()
  const highlight = params.get('highlight')
  const fromNotifications = (location.state as { from?: string } | null)?.from === 'notifications'
  const back = useBack(ROUTES.topicModeration(topicId, 'reports'))
  const [current, setCurrent] = useState(questionId)
  const screen = useQuestionReportsScreen(topicId, current)
  const closeReports = useCloseQuestionReports()
  const close = useWorkshopCommand({ success: 'workshop.reportsClosed', error: 'workshop.reportsCloseError' })
  const [detent, setDetent] = useState<Detent>(highlight ? 'half' : 'peek')
  const [version, setVersion] = useState<Version>('current')
  const [peek, setPeek] = useState(200)
  // Toute la file a été traitée ici : plus rien à trier.
  const [allDone, setAllDone] = useState(false)
  // Pendant la lecture d'une autre question, l'écran précédent reste affiché (et sa file avec lui).
  const data = screen.data
  const queue = data?.queue ?? []
  const index = Math.max(0, queue.indexOf(current))
  const position = queue.length > 1 ? ` · ${t('common.countOf', { index: index + 1, total: queue.length })}` : ''
  const header = (
    <MobileTopBar
      variant="inline"
      back={t(fromNotifications ? 'home.notifications' : 'workshop.moderation')}
      title={t('workshop.reports')}
      subtitle={`${data?.topic.name ?? ''}${position}`}
      onBack={back}
    />
  )

  const select = (next: string) => {
    if (next === current) return
    setCurrent(next)
    setVersion('current')
    setDetent('peek')
  }

  /** « Clore sans modifier » : les signalements ouverts sont écartés, la question suivante de la file arrive. */
  const dismiss = () => {
    const next = queue[index + 1] ?? queue[index - 1]
    close.run(
      () => closeReports.mutateAsync({ path: { questionId: current }, body: { outcome: 'DISMISSED', note: null } }),
      () => (next ? select(next) : setAllDone(true)),
    )
  }

  if (allDone)
    return (
      <Screen header={header}>
        <EmptyState className="pt-16" icon={CheckCircleIcon} title={t('workshop.allDone')} description={t('workshop.allDoneText')} action={<Button onClick={back}>{t('workshop.back')}</Button>} />
      </Screen>
    )
  if (!data)
    return (
      <Screen header={header}>
        {screen.isError ? (
          <EmptyState
            className="pt-16"
            icon={WarningCircleIcon}
            title={t('workshop.reportsUnavailable')}
            description={errorText(screen.error)}
            action={
              <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : (
          <PageSkeleton />
        )}
      </Screen>
    )

  const open = data.open
  const history = historyLine(data.history, open.length > 0, t, language)
  // La question peut ne plus être dans la file (rien d'ouvert) : elle s'affiche seule.
  const pages = queue.includes(current) ? queue : [current]
  const currentPage = pages.indexOf(current)
  const confirmClose = () =>
    showDialog({
      icon: CheckCircleIcon,
      title: t(open.length > 1 ? 'workshop.closeTitleMany' : 'workshop.closeTitleOne', { count: open.length }),
      message: t('workshop.closeText'),
      actions: [
        { label: t('workshop.closeConfirm'), variant: 'filled', onClick: dismiss },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <Screen
      header={
        <>
          {header}
          {data.reported && (
            <div className="px-4 pt-1 pb-2">
              <Segmented
                label={t('workshop.version')}
                value={version}
                onChange={setVersion}
                options={[
                  { value: 'current', label: t('workshop.versionCurrent') },
                  { value: 'reported', label: t('workshop.versionReported') },
                ]}
              />
            </div>
          )}
        </>
      }
      overlay={
        <DetentSheet
          label={t('workshop.reportsOfQuestion')}
          detent={detent}
          onDetentChange={setDetent}
          onPeekHeight={setPeek}
          locked={open.length === 0}
          header={
            <div className="grid gap-2">
              <strong className="jo-type-headline">{open.length > 0 ? t(open.length > 1 ? 'workshop.openMany' : 'workshop.openOne', { count: open.length }) : t('workshop.reportsDone')}</strong>
              {history && (
                <span className="jo-type-caption flex items-center gap-1 text-jo-muted">
                  <ClockCounterClockwiseIcon size={14} aria-hidden />
                  {history}
                </span>
              )}
              {data.reasons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {data.reasons.map(({ reason, count }) => (
                    <Pill key={reason} tone="wrong">
                      {t('common.labelCount', { label: t(REASON_LABEL[reason]), count })}
                    </Pill>
                  ))}
                </div>
              )}
            </div>
          }
          footer={
            open.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                <Button full variant="gray" tone="neutral" loading={close.pending} onClick={confirmClose}>
                  {t('workshop.close')}
                </Button>
                <Button full icon={PencilSimpleIcon} disabled={close.pending} onClick={() => void navigate(ROUTES.questionEditor(topicId, current, true))}>
                  {t('workshop.edit')}
                </Button>
              </div>
            ) : undefined
          }
        >
          <div className="grid gap-3 pt-1">
            {open.map((report) => (
              <ReportCard key={report.reportId} report={report} highlighted={report.reportId === highlight} />
            ))}
          </div>
        </DetentSheet>
      }
    >
      {/* File à balayer comme le lab : défilement horizontal natif aimanté. */}
      <TabsScrollView
        contained
        className="h-full"
        value={current}
        onChange={select}
        pages={pages.map((id, page) => ({
          value: id,
          content:
            id === current ? (
              <QuestionPage screen={data} version={version} peek={peek} />
            ) : Math.abs(page - currentPage) <= NEIGHBOURS ? (
              <QueuePage topicId={topicId} questionId={id} version="current" peek={peek} />
            ) : (
              <PageSkeleton />
            ),
        }))}
      />
    </Screen>
  )
}
