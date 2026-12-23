import type { QuestionStatus } from '@joutio/client/workshop'
import { ArchiveIcon, CheckCircleIcon, HourglassMediumIcon, ProhibitIcon, XCircleIcon, type Icon } from '@phosphor-icons/react'

/** Icône pleine du statut, à gauche de la ligne ; la sous-ligne le dit aussi en toutes lettres (`creation.md` § 1). */
const ICONS: Record<QuestionStatus, { icon: Icon; className: string }> = {
  APPROVED: { icon: CheckCircleIcon, className: 'text-jo-correct' },
  PENDING: { icon: HourglassMediumIcon, className: 'text-jo-accent-ink' },
  REJECTED: { icon: XCircleIcon, className: 'text-jo-wrong' },
  SUSPENDED: { icon: ProhibitIcon, className: 'text-jo-wrong' },
  ARCHIVED: { icon: ArchiveIcon, className: 'text-jo-muted' },
}

export function QuestionStatusIcon({ status }: { status: QuestionStatus }) {
  const { icon: StatusIcon, className } = ICONS[status]
  return <StatusIcon size={20} weight="fill" className={className} aria-hidden />
}
