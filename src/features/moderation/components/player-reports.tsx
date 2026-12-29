import { playerReportCard, type AdminUserReportItem } from '@joutio/client/moderation'
import { useNavigate } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { ReportCard } from '@/ui'

type PlayerReportsProps = {
  pseudonym: string | undefined
  /** Le serveur permet de clore ceux qui attendent. */
  closable: boolean
  /** La page qui les montre : le retour de la décision la nomme. */
  from: 'file' | 'reports'
}

function PlayerReport({ item, pseudonym, closable, from }: PlayerReportsProps & { item: AdminUserReportItem }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const identity = usePlayerIdentity()
  const navigate = useNavigate()
  const { report, reporter } = item
  const src = usePlayerAvatar(reporter ?? undefined)
  return (
    <ReportCard
      {...playerReportCard(item, pseudonym, t, language)}
      onClose={closable && report.status === 'OPEN' ? () => void navigate(ROUTES.moderationReportClosure(report), { state: { from } }) : undefined}
      author={reporter ? { name: reporter.pseudonym, src } : undefined}
      onOpenAuthor={reporter ? identity.open(reporter.playerId) : undefined}
    />
  )
}

/** Les signalements reçus par un joueur, une carte chacun ; `pseudonym` : celui qu'il porte aujourd'hui. */
export function PlayerReports({ reports, ...props }: PlayerReportsProps & { reports: readonly AdminUserReportItem[] }) {
  return (
    <div className="grid gap-3">
      {reports.map((item) => (
        <PlayerReport key={item.report.reportId} item={item} {...props} />
      ))}
    </div>
  )
}
