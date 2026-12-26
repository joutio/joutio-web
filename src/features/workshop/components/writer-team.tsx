import type { TeamMemberItem } from '@joutio/client/workshop'
import { usePlayerIdentity } from '@/features/me'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { PlayerRow, SectionHeader } from '@/ui'

const ROLE_KEY = { CREATOR: 'workshop.creator', ADMIN: 'workshop.roleAdmin', WRITER: 'workshop.roleWriter' } as const

function Member({ member, last }: { member: TeamMemberItem; last: boolean }) {
  const t = useT()
  const identity = usePlayerIdentity()
  const src = usePlayerAvatar(member.player)
  return (
    <PlayerRow
      name={member.player.pseudonym}
      premium={member.player.premium}
      src={src}
      sub={t(ROLE_KEY[member.role])}
      chevron
      onClick={identity.open(member.player.playerId)}
      last={last}
    />
  )
}

/** L'équipe vue par un rédacteur, en lecture seule, dans l'ordre servi : créateur, administrateurs, rédacteurs. */
export function WriterTeam({ members }: { members: readonly TeamMemberItem[] }) {
  const t = useT()
  return (
    <section className="grid gap-3">
      <SectionHeader title={t('workshop.team')} />
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        {members.map((member, index) => (
          <Member key={member.player.playerId} member={member} last={index === members.length - 1} />
        ))}
      </div>
    </section>
  )
}
