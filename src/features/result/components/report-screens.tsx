import { zodResolver } from '@hookform/resolvers/zod'
import { playerReportSchema, useReportPlayer, type PlayerReportReason } from '@joutio/client/player'
import { MAX_REPORT_COMMENT, questionReportDetails, questionReportReasons, questionReportSchema, useReportQuestion, type QuestionReportReason } from '@joutio/client/workshop'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useLanguageStore, useT, type MessageKey } from '@/lib/i18n'
import { Button, Field, FormScreen, ListRow } from '@/ui'
import { toastError } from '@/shared/error'

const PLAYER_REASONS: PlayerReportReason[] = ['HARASSMENT', 'HATE_SPEECH', 'INAPPROPRIATE_CONTENT', 'CHEATING', 'SPAM', 'OTHER']

function Reasons<T extends string>({ items, value, onChange, label, prefix }: { items: readonly T[]; value: readonly T[]; onChange: (next: T[]) => void; label: string; prefix: string }) {
  const t = useT()
  return (
    <div role="group" aria-label={label} className="overflow-hidden rounded-jo-lg bg-jo-surface">
      {items.map((item, index) => (
        <ListRow
          key={item}
          label={t(`${prefix}.${item}` as MessageKey)}
          sub={t(`${prefix}.${item}.sub` as MessageKey)}
          control="check"
          on={value.includes(item)}
          onToggle={(on) => onChange(on ? [...value, item] : value.filter((reason) => reason !== item))}
          last={index === items.length - 1}
        />
      ))}
    </div>
  )
}

/** Commentaire facultatif d'un signalement (`MAX_REPORT_COMMENT`). */
function CommentField({ value, onChange, label, placeholder }: { value: string; onChange: (value: string) => void; label: string; placeholder: string }) {
  return (
    <Field
      label={label}
      placeholder={placeholder}
      multiline
      value={value}
      maxLength={MAX_REPORT_COMMENT}
      counter={`${value.length} / ${MAX_REPORT_COMMENT}`}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

export type ReportPlayerScreenProps = {
  /** Nom de la page d'origine, pour le retour. */
  back: string
  onClose: () => void
  playerId: string
  name: string
  /** Duel en contexte ; absent depuis la Fiche joueur. */
  gameId?: string
  /** Contexte, par exemple « Ce duel · Rois de France ». */
  subtitle: string
  /** Proposé après l'envoi : revient puis demande confirmation du blocage. Absent si déjà bloqué, ou pour un invité. */
  onBlock?: () => void
}

/**
 * Signaler un joueur, depuis le résultat (le duel en contexte) ou sa fiche (`resultat.md` § Signalements). Après
 * l'envoi : « Bloquer {pseudo} » ou « Fermer ».
 */
export function ReportPlayerScreen({ back, onClose, playerId, name, gameId, subtitle, onBlock }: ReportPlayerScreenProps) {
  const t = useT()
  const form = useForm({ resolver: zodResolver(playerReportSchema), mode: 'onChange', defaultValues: { reasons: [] as PlayerReportReason[], comment: '' } })
  const report = useReportPlayer()
  const send = ({ reasons, comment }: { reasons: PlayerReportReason[]; comment: string }) => {
    report.mutate(
      { path: { playerId: playerId }, body: { reasons, comment: comment || null, gameId: gameId ?? null } },
      { onError: (error) => toastError(error, t('report.error')) },
    )
  }
  const sent = report.isSuccess
  return (
    <FormScreen
      title={sent ? t('report.sent') : t('report.playerTitle', { name })}
      subtitle={sent ? undefined : subtitle}
      back={back}
      onBack={onClose}
      footer={
        sent ? (
          onBlock ? (
            <div className="grid gap-2">
              <Button
                full
                variant="tinted"
                tone="destructive"
                onClick={() => {
                  onClose()
                  onBlock()
                }}
              >
                {t('report.block', { name })}
              </Button>
              <Button full variant="plain" tone="neutral" onClick={onClose}>
                {t('report.close')}
              </Button>
            </div>
          ) : (
            <Button full variant="gray" tone="neutral" onClick={onClose}>
              {t('report.close')}
            </Button>
          )
        ) : (
          <Button full size="L" disabled={!form.formState.isValid} loading={report.isPending} onClick={() => void form.handleSubmit(send)()}>
            {t('report.send')}
          </Button>
        )
      }
    >
      {sent ? (
        <p className="jo-type-callout m-0 text-center text-pretty text-jo-muted">{t(onBlock ? 'report.thanksBlock' : 'report.playerThanks')}</p>
      ) : (
        <div className="grid gap-4">
          <Controller
            control={form.control}
            name="reasons"
            render={({ field }) => <Reasons items={PLAYER_REASONS} value={field.value} onChange={field.onChange} label={t('report.playerWhat')} prefix="report.player" />}
          />
          <Controller control={form.control} name="comment" render={({ field }) => <CommentField value={field.value} onChange={field.onChange} label={t('report.details')} placeholder={t('report.playerPlaceholder')} />} />
          <p className="jo-type-caption m-0 text-center text-jo-muted">{t('report.anonymous', { name })}</p>
        </div>
      )}
    </FormScreen>
  )
}

export type ReportQuestionScreenProps = {
  onClose: () => void
  questionId: string | null
  gameId: string
  /** La question telle que jouée. Avec une image, les motifs qui la concernent sont proposés. */
  question: { text: string; image?: string; answer: string }
  /** Par exemple « Question 4 sur 7 ». */
  subtitle: string
  onSent: () => void
}

/** Signaler une question depuis Détails du duel : plusieurs motifs, le créateur du sujet ne voit pas qui signale. */
export function ReportQuestionScreen({ onClose, questionId, gameId, question, subtitle, onSent }: ReportQuestionScreenProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const form = useForm({ resolver: zodResolver(questionReportSchema), mode: 'onChange', defaultValues: { reasons: [] as QuestionReportReason[], comment: '' } })
  const report = useReportQuestion()
  const send = (questionId: string, { reasons, comment }: { reasons: QuestionReportReason[]; comment: string }) => {
    report.mutate(
      { path: { questionId }, body: { gameId, reasons, comment: comment || null, language } },
      { onSuccess: onSent, onError: (error) => toastError(error, t('report.error')) },
    )
  }
  const sent = report.isSuccess
  const items = questionReportReasons(question.image !== undefined).map(({ value }) => value)
  const details = questionReportDetails(useWatch({ control: form.control, name: 'reasons' }))
  return (
    <FormScreen
      title={sent ? t('report.sent') : t('report.questionTitle')}
      subtitle={sent ? undefined : subtitle}
      back={t('result.details')}
      onBack={onClose}
      footer={
        sent ? (
          <Button full variant="gray" tone="neutral" onClick={onClose}>
            {t('report.close')}
          </Button>
        ) : (
          <Button
            full
            size="L"
            disabled={!form.formState.isValid || !questionId}
            loading={report.isPending}
            onClick={() => void form.handleSubmit((values) => questionId && send(questionId, values))()}
          >
            {t('report.send')}
          </Button>
        )
      }
    >
      {sent ? (
        <p className="jo-type-callout m-0 text-center text-pretty text-jo-muted">{t('report.questionThanks')}</p>
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center gap-3 rounded-jo-lg bg-jo-surface px-4 py-3">
            {question.image && <img src={question.image} alt="" className="size-16 flex-none rounded-jo-md object-cover" />}
            <div className="grid min-w-0 gap-1">
              <strong className="jo-type-headline text-pretty wrap-anywhere">{question.text}</strong>
              <span className="jo-type-caption text-pretty text-jo-muted">{t('report.expected', { answer: question.answer })}</span>
            </div>
          </div>
          <Controller
            control={form.control}
            name="reasons"
            render={({ field }) => <Reasons items={items} value={field.value} onChange={field.onChange} label={t('report.questionWhat')} prefix="report.question" />}
          />
          <Controller control={form.control} name="comment" render={({ field }) => <CommentField value={field.value} onChange={field.onChange} label={t(details.label)} placeholder={t(details.placeholder)} />} />
          <p className="jo-type-caption m-0 text-center text-jo-muted">{t('report.questionAnonymous')}</p>
        </div>
      )}
    </FormScreen>
  )
}
