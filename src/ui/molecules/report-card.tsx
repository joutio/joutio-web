import { CaretRightIcon } from '@phosphor-icons/react'
import { Avatar } from '../atoms/avatar'
import { Button } from '../atoms/button'
import { Pill } from '../atoms/pill'
import { useT } from '@/lib/i18n'

export type ReportCardProps = {
  /** Motifs, dans l'ordre servi : c'est par eux que la carte se lit. */
  reasons: readonly string[]
  comment?: string
  /** Précision sous le commentaire, par exemple le pseudonyme porté alors. */
  note?: string
  /** Issue d'un signalement clos. */
  outcome?: string
  /** Clore ce signalement, tant qu'il attend : à la place de l'issue. */
  onClose?: () => void
  /** D'où et quand : « Pendant une partie · Hier ». */
  context: string
  /** Auteur du signalement ; `undefined` : son compte est supprimé. */
  author?: { name: string; src?: string }
  onOpenAuthor?: () => void
}

/** Un signalement à juger : le motif et ce qui est reproché, puis son auteur, dont la ligne ouvre la fiche. */
export function ReportCard({ reasons, comment, note, outcome, onClose, context, author, onOpenAuthor }: ReportCardProps) {
  const t = useT()
  const written = (
    <span className="grid min-w-0 flex-1">
      <span className="jo-type-callout truncate font-semibold">{author?.name ?? t('moderation.reporterDeleted')}</span>
      <span className="jo-type-caption truncate text-jo-muted">{context}</span>
    </span>
  )
  return (
    <article className="overflow-hidden rounded-jo-lg bg-jo-surface">
      <div className="grid gap-1 p-4">
        <div className="flex items-start justify-between gap-3">
          <strong className="jo-type-headline min-w-0 text-pretty">{reasons.join(', ')}</strong>
          {outcome ? (
            <Pill className="flex-none">{outcome}</Pill>
          ) : onClose ? (
            <Button variant="plain" size="S" className="-my-1.5 -mr-2 flex-none" aria-label={t('moderation.closeReportLabel', { reasons: reasons.join(', ') })} onClick={onClose}>
              {t('moderation.close')}
            </Button>
          ) : null}
        </div>
        {comment && <p className="jo-type-body m-0 text-pretty">{comment}</p>}
        {note && <p className="jo-type-callout m-0 text-pretty text-jo-muted">{note}</p>}
      </div>
      {author ? (
        <button type="button" onClick={onOpenAuthor} className="jo-transition jo-focus-inset flex min-h-14 w-full cursor-pointer items-center gap-3 border-t border-jo-border px-4 py-2 text-left jo-pressed:bg-jo-hover">
          <Avatar name={author.name} src={author.src} size="sm" decorative />
          {written}
          <CaretRightIcon size={14} className="flex-none text-jo-muted" aria-hidden />
        </button>
      ) : (
        <div className="flex min-h-14 items-center border-t border-jo-border px-4 py-2">{written}</div>
      )}
    </article>
  )
}
