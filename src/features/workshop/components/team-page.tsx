import { useAddTopicMember, useRemoveTopicMember, useTeamCandidatesScreen, useTeamScreen, useUpdateTopicMemberRole, useWorkshopTopicScreen, workshopTopicName } from '@joutio/client/workshop'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { useDebounced } from '@/shared/use-debounced'
import { useWorkshopCommand } from '../hooks/use-workshop'
import { TeamView } from './team-view'

/**
 * L'équipe d'un sujet (`TeamScreen`). On invite un rédacteur parmi les joueurs hors de l'équipe
 * (`TeamCandidatesScreen`) ; un administrateur doit être Premium : le serveur refuse sinon.
 */
export function TeamPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { topicId = '' } = useParams()
  const back = useBack(ROUTES.myTopic(topicId))
  const topic = useWorkshopTopicScreen(topicId).data
  const team = useTeamScreen(topicId)
  const addMember = useAddTopicMember()
  const updateRole = useUpdateTopicMemberRole()
  const removeMember = useRemoveTopicMember()
  const change = useWorkshopCommand({ error: 'workshop.teamError' })
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim(), 250)
  const candidates = useTeamCandidatesScreen(topicId, q)
  const actions = team.data?.actions ?? []
  return (
    <TeamView
      back={back}
      name={topic ? workshopTopicName(topic.names, language, t) : undefined}
      members={team.data?.members ?? []}
      loading={team.isPending}
      failure={team.isError ? { message: errorText(team.error), retrying: team.isRefetching, retry: () => void team.refetch() } : undefined}
      canManage={actions.includes('MANAGE_TEAM')}
      canInvite={actions.includes('ADD_MEMBERS')}
      busy={change.pending}
      changingRole={updateRole.isPending}
      canSwitchRole={() => actions.includes('ADD_MEMBERS')}
      onSwitchRole={(member, done) => {
        const role = member.role === 'ADMIN' ? 'WRITER' : 'ADMIN'
        change.run(() => updateRole.mutateAsync({ path: { topicId, memberId: member.player.playerId }, body: { role } }), done)
      }}
      onRemove={(member) => change.confirm(() => removeMember.mutateAsync({ path: { topicId, memberId: member.player.playerId } }))}
      query={query}
      onQueryChange={setQuery}
      found={q === '' ? undefined : candidates.data?.players}
      invitingId={addMember.isPending ? addMember.variables?.body.playerId : undefined}
      onInvite={(player, done) =>
        change.run(
          () => addMember.mutateAsync({ path: { topicId }, body: { playerId: player.playerId, role: 'WRITER' } }),
          () => {
            done()
            toast.success(t('workshop.joined', { name: player.pseudonym }))
          },
        )
      }
    />
  )
}
