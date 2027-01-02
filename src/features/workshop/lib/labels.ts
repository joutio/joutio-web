import type { QuestionReportReason, QuestionStatus } from '@joutio/client/workshop'
import type { MessageKey, Translator } from '@/lib/i18n'

/** Motifs d'un signalement de question, traduits (« L'énoncé », « L'image », « Les réponses »). */
export const REASON_LABEL: Record<QuestionReportReason, MessageKey> = {
  QUESTION: 'workshop.reasonQuestion',
  IMAGE: 'workshop.reasonImage',
  ANSWERS: 'workshop.reasonAnswers',
  IMAGE_RIGHTS: 'workshop.reasonImageRights',
}

/** Statut d'une question, en toutes lettres (`creation.md` § 1). */
export const STATUS_LABEL: Record<QuestionStatus, MessageKey> = {
  APPROVED: 'workshop.statusApproved',
  PENDING: 'workshop.statusPending',
  REJECTED: 'workshop.statusRejected',
  SUSPENDED: 'workshop.statusSuspended',
  ARCHIVED: 'workshop.statusArchived',
}

/** « 1 question », « 12 questions ». */
export const questionsLabel = (t: Translator, count: number) => t(count > 1 ? 'workshop.questionsMany' : 'workshop.questionsOne', { count })

/** « 1 signalement », « 3 signalements ». */
export const reportsLabel = (t: Translator, count: number) => t(count > 1 ? 'workshop.reportsMany' : 'workshop.reportsOne', { count })

/** « L'énoncé, Les réponses ». */
export const reasonsLabel = (t: Translator, reasons: readonly QuestionReportReason[]) => reasons.map((reason) => t(REASON_LABEL[reason])).join(', ')
