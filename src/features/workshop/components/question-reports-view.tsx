import { QUESTION_CHOICES, type QuestionChoice } from '@joutio/client/game'
import {
  useArchiveQuestion,
  useCloseQuestionReports,
  useReinstateQuestion,
  useSuspendQuestion,
  type QuestionAction,
  type QuestionDossier,
  type QuestionStatus,
  type ReportItem,
  type WorkshopQuestionView,
} from '@joutio/client/workshop'
import { ArchiveIcon, ArrowCounterClockwiseIcon, CheckCircleIcon, ClockCounterClockwiseIcon, DotsThreeIcon, HourglassMediumIcon, PencilSimpleIcon, ProhibitIcon, WarningCircleIcon, XCircleIcon, type Icon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT, type MessageKey, type Translator } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { showDialog } from '@/shared/dialog'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { Button, cn, DetentSheet, EmptyState, IconButton, Menu, Pill, PlayerRow, QuestionBlock, Screen, Segmented, Skeleton, SwipePages, type Detent, type MenuItem, type PillProps } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'
import { REASON_LABEL, STATUS_LABEL } from '../lib/labels'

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
function historyLine(history: QuestionDossier['history'], open: boolean, t: Translator, language: string): string | undefined {
  if (!history) return undefined
  const outcome = t(history.lastOutcome === 'RESOLVED' ? 'workshop.historyResolved' : 'workshop.historyDismissed', { date: shortDate(history.lastReviewedAt, language) })
  if (!open) return `${outcome.charAt(0).toUpperCase()}${outcome.slice(1)}`
  return t('workshop.historyCount', { count: history.closedCount, last: outcome })
}

/** Statut de la question, en pilule : en jeu, ou ce qui l'en retire. */
const STATUS_PILL: Record<QuestionStatus, { tone: PillProps['tone']; icon: Icon; label: MessageKey }> = {
  APPROVED: { tone: 'correct', icon: CheckCircleIcon, label: 'workshop.inPlay' },
  SUSPENDED: { tone: 'suspended', icon: ProhibitIcon, label: 'workshop.suspended' },
  ARCHIVED: { tone: 'neutral', icon: ArchiveIcon, label: STATUS_LABEL.ARCHIVED },
  PENDING: { tone: 'neutral', icon: HourglassMediumIcon, label: STATUS_LABEL.PENDING },
  REJECTED: { tone: 'wrong', icon: XCircleIcon, label: STATUS_LABEL.REJECTED },
}

/** L'auteur d'un signalement, lu par le staff seul ; un compte supprimé n'a plus de fiche. */
function Reporter({ player, sub }: { player: NonNullable<ReportItem['reporter']>; sub: string }) {
  const src = usePlayerAvatar(player)
  const identity = usePlayerIdentity()
  return <PlayerRow name={player.pseudonym} premium={player.premium} src={src} sub={sub} chevron last className="-mx-4 -mt-2" onClick={identity.open(player.playerId)} />
}

function ReportCard({ report, highlighted }: { report: ReportItem; highlighted: boolean }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { reporter, status } = report
  const written = `${LANGUAGE_NAME[report.language]} · ${shortDate(report.createdAt, language)}`
  return (
    <article className={cn('grid gap-2 rounded-jo-lg bg-jo-raised p-4', highlighted && 'ring-2 ring-jo-accent ring-inset')} aria-current={highlighted ? 'true' : undefined}>
      {highlighted && <span className="jo-type-caption font-semibold text-jo-accent-ink">{t('workshop.reportFromNotification')}</span>}
      {reporter && <Reporter player={reporter} sub={written} />}
      {reporter === null && <span className="jo-type-callout text-jo-muted">{t('moderation.reporterDeleted')}</span>}
      <div className="flex flex-wrap gap-1.5">
        {(status === 'RESOLVED' || status === 'DISMISSED') && <Pill tone="neutral">{t(status === 'RESOLVED' ? 'moderation.reportResolved' : 'moderation.reportDismissed')}</Pill>}
        {report.reasons.map((reason) => (
          <Pill key={reason} tone="wrong">
            {t(REASON_LABEL[reason])}
          </Pill>
        ))}
      </div>
      {report.comment ? <p className="jo-type-body m-0 text-pretty">« {report.comment} »</p> : <p className="jo-type-callout m-0 text-jo-muted">{t('workshop.noComment')}</p>}
      {!reporter && <span className="jo-type-caption text-jo-muted">{written}</span>}
    </article>
  )
}

/** La question telle que les joueurs la voient : actuelle, ou telle que signalée (`reported`). */
function QuestionPage({ dossier, version, peek }: { dossier: QuestionDossier; version: Version; peek: number }) {
  const t = useT()
  const shown = version === 'reported' && dossier.reported ? dossier.reported : dossier
  const status = STATUS_PILL[dossier.status]
  return (
    <div className="flex h-full flex-col gap-3 px-4 pt-2" style={{ paddingBottom: peek + 12 }}>
      <div className="flex items-center justify-between gap-2">
        <span className="jo-type-headline">{t('workshop.question')}</span>
        <Pill tone={status.tone} icon={status.icon}>
          {t(status.label)}
        </Pill>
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

/** Une page voisine de la file : sa question, ou un squelette le temps de sa lecture. */
export type NeighbourProps = { questionId: string; children: (dossier: QuestionDossier | undefined) => ReactNode }

export type QuestionReportsViewProps = {
  /** Écran précédent, par son nom. */
  back: string
  onBack: () => void
  /** La question affichée ; pendant la lecture d'une autre, la précédente reste. */
  current: string
  onSelect: (questionId: string) => void
  dossier: QuestionDossier | undefined
  query: { isError: boolean; error: unknown; isRefetching: boolean; refetch: () => unknown }
  /** Les questions à balayer ; `offset` et `total` quand elles sont une partie d'une liste plus longue. */
  queue: { questions: readonly string[]; offset?: number; total?: number }
  /** Lit une question voisine, quand elle est proche de la page affichée. */
  Neighbour: (props: NeighbourProps) => ReactNode
  /** Ce que dit l'écran une fois la file vidée. */
  doneText: string
  /** Signalement mis en avant (ouverture depuis une notification). */
  highlight?: string | null
  /** Le staff : ce qu'il peut faire de la question, au-delà de clore et modifier. Absent pour l'équipe du sujet. */
  staffActions?: readonly QuestionAction[]
}

/**
 * Signalements d'une question (`creation.md`, Signalements d'une question ; `moderation.md` § 4 pour le staff), en file de
 * tri sans bottom nav : la question en plein écran, telle que les joueurs la voient (Actuelle / Signalée), et ses
 * signalements dans une feuille à crans ; on balaie entre les questions de la file. Clore (confirmé) écarte les
 * signalements ouverts et passe à la suivante ; Modifier ouvre l'éditeur, qui les clôt à l'enregistrement.
 */
export function QuestionReportsView({ back, onBack, current, onSelect, dossier, query, queue, Neighbour, doneText, highlight, staffActions }: QuestionReportsViewProps) {
  const t = useT()
  const navigate = useNavigate()
  const language = useLanguageStore((state) => state.language)
  const closeReports = useCloseQuestionReports()
  const suspendQuestion = useSuspendQuestion()
  const reinstateQuestion = useReinstateQuestion()
  const archiveQuestion = useArchiveQuestion()
  const close = useWorkshopCommand({ success: 'workshop.reportsClosed', error: 'workshop.reportsCloseError' })
  const suspend = useWorkshopCommand({ success: 'moderation.suspended', error: 'workshop.lifecycleError' })
  const reinstate = useWorkshopCommand({ success: 'moderation.reinstated', error: 'workshop.lifecycleError' })
  const archive = useWorkshopCommand({ success: 'moderation.archived', error: 'workshop.lifecycleError' })
  const pending = close.pending || suspend.pending || reinstate.pending || archive.pending
  const [detent, setDetent] = useState<Detent>(highlight ? 'half' : 'peek')
  const [version, setVersion] = useState<Version>('current')
  const [peek, setPeek] = useState(200)
  const [menuOpen, setMenuOpen] = useState(false)
  // Toute la file a été traitée ici : plus rien à trier.
  const [allDone, setAllDone] = useState(false)

  const { questions, offset = 0, total = questions.length } = queue
  const index = questions.indexOf(current)
  const position = index >= 0 && total > 1 ? ` · ${t('common.countOf', { index: offset + index + 1, total })}` : ''
  const bar = { back, title: t('workshop.reports'), subtitle: `${dossier?.topic.name ?? ''}${position}`, onBack, compact: true }

  const select = (next: string) => {
    if (next === current) return
    onSelect(next)
    setVersion('current')
    setDetent('peek')
  }

  if (allDone)
    return (
      <Screen {...bar} subtitle={dossier?.topic.name}>
        <EmptyState className="pt-16" icon={CheckCircleIcon} title={t('workshop.allDone')} description={doneText} action={<Button onClick={onBack}>{t('workshop.back')}</Button>} />
      </Screen>
    )
  if (!dossier)
    return (
      <Screen {...bar}>
        {query.isError ? (
          <EmptyState
            className="pt-16"
            icon={WarningCircleIcon}
            title={t('workshop.reportsUnavailable')}
            description={errorText(query.error)}
            action={
              <Button loading={query.isRefetching} onClick={() => void query.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : (
          <PageSkeleton />
        )}
      </Screen>
    )

  const { open, reports } = dossier
  const history = historyLine(dossier.history, open > 0, t, language)
  // La question peut ne plus être dans la file (rien d'ouvert) : elle s'affiche seule.
  const pages = index >= 0 ? questions : [current]
  const currentPage = pages.indexOf(current)

  const closeOpen = (outcome: 'RESOLVED' | 'DISMISSED') => closeReports.mutateAsync({ path: { questionId: current }, body: { outcome, note: null } })
  /** Une question dont les signalements viennent d'être clos quitte la file : la suivante arrive. La promesse garde ouvert le dialog d'une action du menu. */
  const settle = (command: typeof close, work: () => Promise<unknown>) => {
    const next = index < 0 ? questions[0] : (questions[index + 1] ?? questions[index - 1])
    return command.confirm(work, open === 0 ? undefined : () => (next ? select(next) : setAllDone(true)))
  }
  const cancel = { label: t('common.cancel'), variant: 'plain', tone: 'neutral' } as const
  const confirmClose = () =>
    showDialog({
      icon: CheckCircleIcon,
      title: t(open > 1 ? 'workshop.closeTitleMany' : 'workshop.closeTitleOne', { count: open }),
      message: t('workshop.closeText'),
      actions: [{ label: t('workshop.closeConfirm'), variant: 'filled', onClick: () => void settle(close, () => closeOpen('DISMISSED')) }, cancel],
    })
  /** Suspendre ne clôt rien : la question reste dans la file, et à l'écran. */
  const confirmSuspend = () =>
    showDialog({
      icon: ProhibitIcon,
      title: t('moderation.suspendTitle'),
      message: t(open > 0 ? 'moderation.suspendOpenText' : 'moderation.suspendText'),
      actions: [
        {
          label: t('moderation.suspend'),
          variant: 'filled',
          onClick: () => suspend.confirm(() => suspendQuestion.mutateAsync({ path: { questionId: current }, body: { note: null } })),
        },
        cancel,
      ],
    })
  const confirmReinstate = () =>
    showDialog({
      icon: ArrowCounterClockwiseIcon,
      title: t('moderation.reinstateTitle'),
      message: t(open > 0 ? 'moderation.reinstateOpenText' : 'moderation.reinstateText'),
      actions: [
        {
          label: t('moderation.reinstate'),
          variant: 'filled',
          onClick: () =>
            settle(reinstate, async () => {
              await reinstateQuestion.mutateAsync({ path: { questionId: current }, body: { note: null } })
              if (open > 0) await closeOpen('DISMISSED')
            }),
        },
        cancel,
      ],
    })
  const confirmArchive = () =>
    showDialog({
      icon: ArchiveIcon,
      title: t('workshop.archiveTitle'),
      message: t(open > 0 ? 'moderation.archiveOpenText' : 'moderation.archiveText'),
      actions: [
        {
          label: t('workshop.archive'),
          variant: 'filled',
          onClick: () =>
            settle(archive, async () => {
              await archiveQuestion.mutateAsync({ path: { questionId: current }, body: { note: null } })
              if (open > 0) await closeOpen('RESOLVED')
            }),
        },
        cancel,
      ],
    })
  const menu: MenuItem[] = [
    ...(staffActions?.includes('SUSPEND') ? [{ label: t('moderation.suspend'), icon: ProhibitIcon, onClick: confirmSuspend }] : []),
    ...(staffActions?.includes('REINSTATE') ? [{ label: t('moderation.reinstate'), icon: ArrowCounterClockwiseIcon, onClick: confirmReinstate }] : []),
    ...(staffActions?.includes('ARCHIVE') ? [{ label: t('workshop.archive'), icon: ArchiveIcon, onClick: confirmArchive }] : []),
  ]
  const edit = () => void navigate(ROUTES.questionEditor(dossier.topic.topicId, current, open > 0))

  return (
    <Screen
      {...bar}
      actions={menu.length > 0 ? <IconButton icon={DotsThreeIcon} label={t('player.more')} variant="plain" tone="neutral" disabled={pending} onClick={() => setMenuOpen(true)} /> : undefined}
      overlay={
        <>
          <DetentSheet
            label={t('workshop.reportsOfQuestion')}
            detent={detent}
            onDetentChange={setDetent}
            onPeekHeight={setPeek}
            locked={reports.length === 0}
            header={
              <div className="grid gap-2">
                <strong className="jo-type-headline">{open > 0 ? t(open > 1 ? 'workshop.openMany' : 'workshop.openOne', { count: open }) : t('workshop.reportsDone')}</strong>
                {history && (
                  <span className="jo-type-caption flex items-center gap-1 text-jo-muted">
                    <ClockCounterClockwiseIcon size={14} aria-hidden />
                    {history}
                  </span>
                )}
                {dossier.reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {dossier.reasons.map(({ reason, count }) => (
                      <Pill key={reason} tone="wrong">
                        {t('common.labelCount', { label: t(REASON_LABEL[reason]), count })}
                      </Pill>
                    ))}
                  </div>
                )}
              </div>
            }
            footer={
              open > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button full variant="gray" tone="neutral" loading={close.pending} disabled={pending} onClick={confirmClose}>
                    {t('workshop.close')}
                  </Button>
                  <Button full icon={PencilSimpleIcon} disabled={pending} onClick={edit}>
                    {t('workshop.edit')}
                  </Button>
                </div>
              ) : staffActions?.includes('EDIT') ? (
                <Button full variant="gray" tone="neutral" icon={PencilSimpleIcon} disabled={pending} onClick={edit}>
                  {t('workshop.edit')}
                </Button>
              ) : undefined
            }
          >
            <div className="grid gap-3 pt-1">
              {reports.map((report) => (
                <ReportCard key={report.reportId} report={report} highlighted={report.reportId === highlight} />
              ))}
            </div>
          </DetentSheet>
          {menuOpen && (
            <div className="absolute inset-0 z-20" onClick={() => setMenuOpen(false)}>
              <Menu className="absolute top-[calc(var(--jo-safe-top,0px)+var(--jo-size-top-bar))] right-3 origin-top-right" items={menu} />
            </div>
          )}
        </>
      }
      sticky={
        dossier.reported && (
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
        )
      }
    >
      {/* File à balayer comme le lab : défilement horizontal natif aimanté. */}
      <SwipePages
        className="h-full"
        value={current}
        onChange={select}
        pages={pages.map((id, page) => ({
          value: id,
          content:
            id === current ? (
              <QuestionPage dossier={dossier} version={version} peek={peek} />
            ) : Math.abs(page - currentPage) <= NEIGHBOURS ? (
              <Neighbour questionId={id}>{(neighbour) => (neighbour ? <QuestionPage dossier={neighbour} version="current" peek={peek} /> : <PageSkeleton />)}</Neighbour>
            ) : (
              <PageSkeleton />
            ),
        }))}
      />
    </Screen>
  )
}
