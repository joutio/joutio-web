import type { PlayerCard } from '@joutio/client/player'
import { useAddTopicMember, useRemoveTopicMember, useTeamCandidatesScreen, useTeamScreen, useUpdateTopicMemberRole, useWorkshopTopicScreen, type TeamMemberItem, workshopTopicName } from '@joutio/client/workshop'
import { ShieldCheckIcon, TrashIcon, UserPlusIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { showPremium } from '@/features/premium'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { useDebounced } from '@/shared/use-debounced'
import { Button, cn, EmptyState, FloatingButton, ListRow, MobileSheet, MorphingHeader, StickyBar, PlayerRow, Screen, SearchField, Segmented, Skeleton, TabsScrollView } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'
import { errorText } from '@/shared/error'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/** Un membre : sa ligne ouvre la gestion de son rôle ; celle du créateur, non modifiable, ouvre sa fiche. */
function MemberRow({ member, last, disabled, onManage }: { member: TeamMemberItem; last: boolean; disabled: boolean; onManage?: () => void }) {
  const t = useT()
  const identity = usePlayerIdentity()
  const src = usePlayerAvatar(member.player)
  const creator = member.role === 'CREATOR'
  return (
    <PlayerRow
      name={member.player.pseudonym}
      premium={member.player.premium}
      src={src}
      sub={creator ? t('workshop.creator') : undefined}
      chevron={creator || Boolean(onManage)}
      disabled={disabled}
      onClick={creator ? identity.open(member.player.playerId) : onManage}
      last={last}
    />
  )
}

/** Un joueur à inviter ; un compte suspendu n'est pas proposé. */
function CandidateRow({ player, last, loading, disabled, onPick }: { player: PlayerCard; last: boolean; loading: boolean; disabled: boolean; onPick: () => void }) {
  const src = usePlayerAvatar(player)
  if (player.suspended) return null
  return <PlayerRow name={player.pseudonym} premium={player.premium} src={src} chevron loading={loading} disabled={disabled} onClick={onPick} last={last} />
}

/**
 * Équipe (`creation.md` § 1 et § 7, `TeamScreen`), comme le mobile : onglets Administrateurs (créateur compris, non
 * modifiable) et Rédacteurs ; le bouton flottant n'est que sur le second. Une ligne ouvre une feuille : changer le rôle, retirer après confirmation. Le bouton flottant invite un rédacteur parmi
 * les joueurs hors de l'équipe (`TeamCandidatesScreen`) ; sans équipe Premium, la feuille Premium s'ouvre. Un
 * administrateur doit être Premium : le serveur refuse sinon.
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
  const [selected, setSelected] = useState<TeamMemberItem>()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'ADMIN' | 'WRITER'>('ADMIN')
  const q = useDebounced(query.trim(), 250)
  const candidates = useTeamCandidatesScreen(topicId, q)
  const actions = team.data?.actions ?? []
  const manage = actions.includes('MANAGE_TEAM')
  const addMembers = actions.includes('ADD_MEMBERS')
  const members = team.data?.members ?? []
  const found = candidates.data?.players ?? []
  const name = topic ? workshopTopicName(topic.names, language, t) : undefined

  const confirmRemove = (member: TeamMemberItem) =>
    showDialog({
      tone: 'danger',
      icon: TrashIcon,
      title: t('workshop.removeTitle', { name: member.player.pseudonym }),
      message: t('workshop.removeText'),
      actions: [
        {
          label: t('workshop.remove'),
          variant: 'tinted',
          tone: 'destructive',
          onClick: () => change.confirm(() => removeMember.mutateAsync({ path: { topicId, memberId: member.player.playerId } })),
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  const page = (role: 'ADMIN' | 'WRITER') => {
    const list = members.filter((member) => (member.role === 'WRITER') === (role === 'WRITER'))
    return (
      // Sans `content-start`, la grille étirée à la hauteur de l'écran (`fill`) distribue la place à ses lignes.
      <div className={cn('grid gap-4 px-4 pt-1 pb-4', list.length > 0 && 'content-start')}>
        {list.length > 0 ? (
          <>
            <div className={CARD}>
              {list.map((member, index) => (
                <MemberRow
                  key={member.player.playerId}
                  member={member}
                  disabled={change.pending}
                  onManage={manage ? () => setSelected(member) : undefined}
                  last={index === list.length - 1}
                />
              ))}
            </div>
            <p className="jo-type-caption m-0 text-pretty text-jo-muted">{t('workshop.rolesText')}</p>
          </>
        ) : (
          <EmptyState icon={UserPlusIcon} title={t('workshop.noWriter')} description={t('workshop.noWriterText')} />
        )}
      </div>
    )
  }

  const tabs = (['ADMIN', 'WRITER'] as const).map((value) => ({
    value,
    label: t('common.labelCount', {
      label: t(value === 'ADMIN' ? 'workshop.admins' : 'workshop.writers'),
      count: members.filter((member) => (member.role === 'WRITER') === (value === 'WRITER')).length,
    }),
  }))
  const listed = !team.isPending && !team.isError

  const content = () => {
    if (team.isPending)
      return (
        <div className="grid gap-2 px-4 pt-1" aria-label={t('common.loading')}>
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </div>
      )
    if (team.isError)
      return (
        <EmptyState
          icon={WarningCircleIcon}
          title={t('workshop.teamUnavailable')}
          description={errorText(team.error)}
          action={
            <Button loading={team.isRefetching} onClick={() => void team.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    return <TabsScrollView fill value={tab} onChange={setTab} pages={tabs.map(({ value }) => ({ value, content: page(value) }))} />
  }

  return (
    <Screen
      header={<MorphingHeader back={t('workshop.topic')} title={t('workshop.team')} onBack={back} />}
      floating={
        manage && tab === 'WRITER' ? (
          <FloatingButton
            icon={UserPlusIcon}
            onClick={() => {
              if (!addMembers) return showPremium('team')
              setQuery('')
              setInviteOpen(true)
            }}
          >
            {t('workshop.invite')}
          </FloatingButton>
        ) : undefined
      }
      overlay={
        <>
          <MobileSheet open={selected !== undefined} onClose={() => setSelected(undefined)} title={selected?.player.pseudonym ?? ''}>
            {selected && (
              <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
                {addMembers && (
                  <ListRow
                    icon={ShieldCheckIcon}
                    label={t(selected.role === 'ADMIN' ? 'workshop.makeWriter' : 'workshop.makeAdmin')}
                    control="none"
                    loading={updateRole.isPending}
                    disabled={change.pending}
                    onClick={() => {
                      const role = selected.role === 'ADMIN' ? 'WRITER' : 'ADMIN'
                      change.run(
                        () => updateRole.mutateAsync({ path: { topicId, memberId: selected.player.playerId }, body: { role } }),
                        () => setSelected(undefined),
                      )
                    }}
                  />
                )}
                <ListRow
                  icon={TrashIcon}
                  label={t('workshop.removeMember')}
                  control="none"
                  destructive
                  onClick={() => {
                    confirmRemove(selected)
                    setSelected(undefined)
                  }}
                  last
                />
              </div>
            )}
          </MobileSheet>
          <MobileSheet open={inviteOpen} onClose={() => setInviteOpen(false)} title={t('workshop.invite')} subtitle={name} tall>
            <div className="grid gap-3">
              <div className="sticky top-0 z-10 bg-jo-surface pb-1">
                <SearchField value={query} onChange={setQuery} placeholder={t('social.search')} label={t('social.search')} />
              </div>
              {found.length > 0 ? (
                <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
                  {found.map(({ player }, index) => (
                    <CandidateRow
                      key={player.playerId}
                      player={player}
                      loading={addMember.isPending && addMember.variables?.body.playerId === player.playerId}
                      disabled={change.pending}
                      onPick={() =>
                        change.run(
                          () => addMember.mutateAsync({ path: { topicId }, body: { playerId: player.playerId, role: 'WRITER' } }),
                          () => {
                            setInviteOpen(false)
                            toast.success(t('workshop.joined', { name: player.pseudonym }))
                          },
                        )
                      }
                      last={index === found.length - 1}
                    />
                  ))}
                </div>
              ) : q !== '' && candidates.data ? (
                <EmptyState icon={UserPlusIcon} title={t('social.noPlayer')} description={t('social.noPlayerText')} />
              ) : (
                <p className="jo-type-callout m-0 text-jo-muted">{t('workshop.inviteHint')}</p>
              )}
            </div>
          </MobileSheet>
        </>
      }
    >
      {listed && (
        <StickyBar className="flex-none px-4 pt-1 pb-3">
          <Segmented tabs label={t('workshop.team')} options={tabs} value={tab} onChange={setTab} />
        </StickyBar>
      )}
      {content()}
    </Screen>
  )
}
