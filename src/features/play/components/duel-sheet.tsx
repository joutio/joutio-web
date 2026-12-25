import { contentOfPages } from '@joutio/client/core'
import type { BotDifficulty } from '@joutio/client/game'
import { useSocialScreen, type PlayerRowItem, type SocialTab } from '@joutio/client/player'
import { GlobeHemisphereWestIcon, LinkIcon, RobotIcon, UsersThreeIcon, UserPlusIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { useT, type MessageKey } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { feedFooterProps } from '@/shared/paging'
import { Button, EmptyState, FeedFooter, ListRow, MobileSheet, PlayerRow, RadioGroup, Segmented, Skeleton } from '@/ui'
import { useBotDifficulty, useChallengePlayer, useCreatePrivateRoom, useStartMatchmaking, useStartTraining, type PlayTopic } from '../hooks/use-play'

export type DuelStep = 'modes' | 'training' | 'player'

/** Ordre des modes : décision du 2026-11-10 (`lancer-partie.md` § 5). */
const MODES = [
  { id: 'world', icon: GlobeHemisphereWestIcon, label: 'play.modeWorld', sub: 'play.modeWorldSub' },
  { id: 'player', icon: UserPlusIcon, label: 'play.modePlayer', sub: 'play.modePlayerSub' },
  { id: 'training', icon: RobotIcon, label: 'play.modeTraining', sub: 'play.modeTrainingSub' },
  { id: 'room', icon: LinkIcon, label: 'play.modeRoom', sub: 'play.modeRoomSub' },
] as const satisfies readonly { id: string; icon: unknown; label: MessageKey; sub: MessageKey }[]

const LEVELS: readonly { value: BotDifficulty; label: MessageKey; sub: MessageKey }[] = [
  { value: 'EASY', label: 'play.levelEasy', sub: 'play.levelEasySub' },
  { value: 'NORMAL', label: 'play.levelNormal', sub: 'play.levelNormalSub' },
  { value: 'HARD', label: 'play.levelHard', sub: 'play.levelHardSub' },
]

function ContactCard({ row, last, loading, disabled, onClick }: { row: PlayerRowItem; last: boolean; loading: boolean; disabled: boolean; onClick: () => void }) {
  const src = usePlayerAvatar(row.player)
  return <PlayerRow name={row.player.pseudonym} premium={row.player.premium} src={src} chevron loading={loading} disabled={disabled} onClick={onClick} last={last} />
}

/** Mes abonnements ou abonnés (écran Social), montés seulement quand l'étape est ouverte. */
function PlayerList({ tab, sendingTo, onChallenge }: { tab: SocialTab; sendingTo?: string; onChallenge: (row: PlayerRowItem) => void }) {
  const t = useT()
  const list = useSocialScreen(tab)
  const rows = contentOfPages(list.data?.pages, (page) => page.players)
  if (list.isPending)
    return (
      <div className="grid gap-2">
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </div>
    )
  if (rows.length === 0) return <EmptyState icon={UsersThreeIcon} title={t('play.noPlayerTitle')} description={t('play.noPlayerText')} />
  return (
    <>
      <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {rows.map((row, index) => (
          <ContactCard key={row.player.playerId} row={row} loading={sendingTo === row.player.playerId} disabled={sendingTo !== undefined} last={index === rows.length - 1} onClick={() => onChallenge(row)} />
        ))}
      </div>
      <FeedFooter {...feedFooterProps(list)} endLabel={t('play.playersEnd')} />
    </>
  )
}

export type DuelSheetProps = {
  open: boolean
  onClose: () => void
  topic: PlayTopic
  /** Étape ouverte d'emblée (matchmaking : « Défier un ami »). */
  startStep?: DuelStep
  /** Ouvre seulement `startStep`, sans la feuille des modes dessous ni retour vers elle. */
  direct?: boolean
}

/**
 * Lancer un duel (`lancer-partie.md` § 1, lab `duel-sheet.tsx`) : quatre modes ; difficulté et adversaire s'empilent
 * par-dessus, les fermer ramène aux modes. La difficulté reste en mémoire sur l'appareil.
 */
export function DuelSheet({ open, onClose, topic, startStep = 'modes', direct = false }: DuelSheetProps) {
  const t = useT()
  const [step, setStep] = useState<DuelStep>(startStep)
  const wasOpen = useRef(open)
  const level = useBotDifficulty((state) => state.difficulty)
  const setLevel = useBotDifficulty((state) => state.set)
  const [contacts, setContacts] = useState<SocialTab>('FOLLOWING')
  const matchmaking = useStartMatchmaking()
  const training = useStartTraining()
  const room = useCreatePrivateRoom()
  const challenge = useChallengePlayer()

  // Repart du début à l'ouverture : la feuille garde son contenu pendant qu'elle se referme.
  useEffect(() => {
    if (open && !wasOpen.current) {
      setStep(direct ? startStep : 'modes')
    }
    wasOpen.current = open
  }, [open, direct, startStep])

  // En accès direct, fermer l'étape ferme tout : il n'y a pas de modes où revenir.
  const toModes = direct ? onClose : () => setStep('modes')
  const pending = matchmaking.isPending || room.isPending
  const choose = (mode: (typeof MODES)[number]['id']) => {
    if (pending) return
    if (mode === 'player' || mode === 'training') return setStep(mode)
    if (mode === 'world') matchmaking.start(topic.topicId, { onSuccess: onClose })
    else room.start(topic.topicId, { onSuccess: onClose })
  }

  return (
    <>
      {/* Tant qu'une feuille est empilée, Échap et le voile ne ferment qu'elle. */}
      <MobileSheet open={open && !direct} onClose={step === 'modes' ? onClose : toModes} title={t('topic.duel')} subtitle={topic.name}>
        <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
          {MODES.map((mode, index) => (
            <ListRow key={mode.id} icon={mode.icon} label={t(mode.label)} sub={t(mode.sub)} control="chevron" loading={(mode.id === 'world' && matchmaking.isPending) || (mode.id === 'room' && room.isPending)} disabled={pending} onClick={() => choose(mode.id)} last={index === MODES.length - 1} />
          ))}
        </div>
      </MobileSheet>
      <MobileSheet
        open={open && step === 'training'}
        onClose={toModes}
        title={t('play.levelTitle')}
        subtitle={topic.name}
        footer={
          <Button full loading={training.isPending} onClick={() => training.start(topic.topicId, level, { onSuccess: onClose })}>
            {t('play.startTraining')}
          </Button>
        }
      >
        <div className="grid gap-3">
          <RadioGroup label={t('play.level')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
            {LEVELS.map(({ value, label, sub }, index) => (
              <ListRow key={value} icon={RobotIcon} label={t(label)} sub={t(sub)} control="radio" on={level === value} onToggle={() => setLevel(value)} last={index === LEVELS.length - 1} />
            ))}
          </RadioGroup>
          <p className="jo-type-caption m-0 text-center text-pretty text-jo-muted">{t('play.noXp')}</p>
        </div>
      </MobileSheet>
      <MobileSheet open={open && step === 'player'} onClose={toModes} title={t('play.playerTitle')} subtitle={topic.name} tall>
        <div className="grid gap-3">
          <div className="sticky top-0 z-10 grid gap-2 bg-jo-surface pb-1">
            <Segmented
              label={t('play.contacts')}
              options={[
                { value: 'FOLLOWING', label: t('play.following') },
                { value: 'FOLLOWERS', label: t('play.followers') },
              ]}
              value={contacts}
              onChange={setContacts}
            />
          </div>
          {open && step === 'player' && (
            <PlayerList
              tab={contacts}
              sendingTo={challenge.opponentId}
              onChallenge={({ player }) => {
                if (!challenge.isPending) challenge.start({ topic, opponent: player }, { onSuccess: onClose })
              }}
            />
          )}
        </div>
      </MobileSheet>
    </>
  )
}
