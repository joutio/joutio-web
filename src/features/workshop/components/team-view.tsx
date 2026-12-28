import type { PlayerCard, PlayerRowItem } from '@joutio/client/player'
import type { TeamMemberItem } from '@joutio/client/workshop'
import { ShieldCheckIcon, TrashIcon, UserPlusIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { usePlayerIdentity } from '@/features/me'
import { showPremium } from '@/features/premium'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { showDialog } from '@/shared/dialog'
import { Button, cn, EmptyState, FloatingButton, ListRow, MobileSheet, PlayerRow, Screen, SearchField, Segmented, Skeleton, TabPanel } from '@/ui'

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

export type TeamViewProps = {
  back: () => void
  /** Le nom du sujet, sous le titre de la feuille d'invitation. */
  name?: string
  members: readonly TeamMemberItem[]
  loading?: boolean
  /** La lecture de l'équipe a échoué. */
  failure?: { message: string; retrying: boolean; retry: () => void }
  /** Changer un rôle et retirer. */
  canManage: boolean
  /** Inviter ; sinon le bouton ouvre la feuille Premium. */
  canInvite: boolean
  busy?: boolean
  changingRole?: boolean
  /** Peut-on donner l'autre rôle à ce membre ? */
  canSwitchRole: (member: TeamMemberItem) => boolean
  onSwitchRole: (member: TeamMemberItem, done: () => void) => void
  onRemove: (member: TeamMemberItem) => unknown
  query: string
  onQueryChange: (query: string) => void
  /** Les joueurs trouvés ; `undefined` tant que rien n'est cherché ou lu. */
  found: readonly PlayerRowItem[] | undefined
  invitingId?: string
  onInvite: (player: PlayerCard, done: () => void) => void
}

/**
 * Équipe (`creation.md` § 1 et § 7), comme le mobile : onglets Administrateurs (créateur compris, non modifiable) et
 * Rédacteurs ; le bouton flottant n'est que sur le second. Une ligne ouvre une feuille : changer le rôle, retirer après
 * confirmation.
 */
export function TeamView({ back, name, members, loading = false, failure, canManage, canInvite, busy = false, changingRole = false, canSwitchRole, onSwitchRole, onRemove, query, onQueryChange, found, invitingId, onInvite }: TeamViewProps) {
  const t = useT()
  const [selected, setSelected] = useState<TeamMemberItem>()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [tab, setTab] = useState<'ADMIN' | 'WRITER'>('ADMIN')

  const confirmRemove = (member: TeamMemberItem) =>
    showDialog({
      tone: 'danger',
      icon: TrashIcon,
      title: t('workshop.removeTitle', { name: member.player.pseudonym }),
      message: t('workshop.removeText'),
      actions: [
        { label: t('workshop.remove'), variant: 'tinted', tone: 'destructive', onClick: () => onRemove(member) },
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
                  disabled={busy}
                  onManage={canManage ? () => setSelected(member) : undefined}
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
  const listed = !loading && !failure

  const content = () => {
    if (loading)
      return (
        <div className="grid gap-2 px-4 pt-1" aria-label={t('common.loading')}>
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </div>
      )
    if (failure)
      return (
        <EmptyState
          icon={WarningCircleIcon}
          title={t('workshop.teamUnavailable')}
          description={failure.message}
          action={
            <Button loading={failure.retrying} onClick={failure.retry}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    return <TabPanel value={tab} pages={tabs.map(({ value }) => ({ value, content: page(value) }))} />
  }

  return (
    <Screen
      back={t('workshop.topic')}
      title={t('workshop.team')}
      onBack={back}
      floating={
        canManage && tab === 'WRITER' ? (
          <FloatingButton
            icon={UserPlusIcon}
            onClick={() => {
              if (!canInvite) return showPremium('team')
              onQueryChange('')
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
                {canSwitchRole(selected) && (
                  <ListRow
                    icon={ShieldCheckIcon}
                    label={t(selected.role === 'ADMIN' ? 'workshop.makeWriter' : 'workshop.makeAdmin')}
                    control="none"
                    loading={changingRole}
                    disabled={busy}
                    onClick={() => onSwitchRole(selected, () => setSelected(undefined))}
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
                <SearchField value={query} onChange={onQueryChange} placeholder={t('social.search')} label={t('social.search')} />
              </div>
              {found && found.length > 0 ? (
                <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
                  {found.map(({ player }, index) => (
                    <CandidateRow
                      key={player.playerId}
                      player={player}
                      loading={invitingId === player.playerId}
                      disabled={busy}
                      onPick={() => onInvite(player, () => setInviteOpen(false))}
                      last={index === found.length - 1}
                    />
                  ))}
                </div>
              ) : found ? (
                <EmptyState icon={UserPlusIcon} title={t('social.noPlayer')} description={t('social.noPlayerText')} />
              ) : (
                <p className="jo-type-callout m-0 text-jo-muted">{t('workshop.inviteHint')}</p>
              )}
            </div>
          </MobileSheet>
        </>
      }
      sticky={
        listed && (
          <div className="px-4 pt-1 pb-3">
            <Segmented tabs label={t('workshop.team')} options={tabs} value={tab} onChange={setTab} />
          </div>
        )
      }
    >
      {content()}
    </Screen>
  )
}
