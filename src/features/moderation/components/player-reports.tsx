import { playerReportCard, type AdminUserReportItem } from '@joutio/client/moderation'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ReportCard } from '@/ui'

function PlayerReport({ item, pseudonym }: { item: AdminUserReportItem; pseudonym: string | undefined }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const identity = usePlayerIdentity()
  const { reporter } = item
  const src = usePlayerAvatar(reporter ?? undefined)
  return (
    <ReportCard
      {...playerReportCard(item, pseudonym, t, language)}
      author={reporter ? { name: reporter.pseudonym, src } : undefined}
      onOpenAuthor={reporter ? identity.open(reporter.playerId) : undefined}
    />
  )
}

/** Les signalements reçus par un joueur, une carte chacun ; `pseudonym` : celui qu'il porte aujourd'hui. */
export function PlayerReports({ reports, pseudonym }: { reports: readonly AdminUserReportItem[]; pseudonym: string | undefined }) {
  return (
    <div className="grid gap-3">
      {reports.map((item) => (
        <PlayerReport key={item.report.reportId} item={item} pseudonym={pseudonym} />
      ))}
    </div>
  )
}
