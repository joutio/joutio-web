import { MIN_SEARCH_LENGTH, useProfileScreen, useSearchScreen } from '@joutio/client/player'
import { useNewTopic, workshopTopicName, type TeamMemberItem } from '@joutio/client/workshop'
import { useState } from 'react'
import { useLanguageStore, useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { useDebounced } from '@/shared/use-debounced'
import { useCreationQuota } from '../hooks/use-workshop'
import { TeamView } from './team-view'

/** L'équipe d'un sujet pas encore enregistré : les invitations partent avec lui. */
export function NewTeamPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const back = useBack(ROUTES.newTopic)
  const names = useNewTopic((state) => state.names)
  const invited = useNewTopic((state) => state.members)
  const saveMember = useNewTopic((state) => state.saveMember)
  const removeMember = useNewTopic((state) => state.removeMember)
  const me = useProfileScreen().data?.player
  const premium = useCreationQuota()?.premium === true
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim(), 250)
  const search = useSearchScreen(q)
  const members: TeamMemberItem[] = [...(me ? [{ player: me, role: 'CREATOR' as const }] : []), ...invited]
  const taken = new Set(members.map((member) => member.player.playerId))
  return (
    <TeamView
      back={back}
      name={workshopTopicName(names, language, t)}
      members={members}
      loading={!me}
      canManage
      canInvite={premium}
      // Un administrateur doit être Premium.
      canSwitchRole={(member) => member.role === 'ADMIN' || member.player.premium}
      onSwitchRole={(member, done) => {
        saveMember(member.player, member.role === 'ADMIN' ? 'WRITER' : 'ADMIN')
        done()
      }}
      onRemove={(member) => removeMember(member.player.playerId)}
      query={query}
      onQueryChange={setQuery}
      found={q.length < MIN_SEARCH_LENGTH ? undefined : search.data?.players.filter((row) => !taken.has(row.player.playerId))}
      onInvite={(player, done) => {
        saveMember(player, 'WRITER')
        done()
        toast.success(t('workshop.memberLater', { name: player.pseudonym }))
      }}
    />
  )
}
