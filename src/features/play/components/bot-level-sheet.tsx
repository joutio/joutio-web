import type { BotDifficulty } from '@joutio/client/game'
import { RobotIcon } from '@phosphor-icons/react'
import { useT, type MessageKey } from '@/lib/i18n'
import { Button, ListRow, MobileSheet, RadioGroup } from '@/ui'
import { useBotDifficulty } from '../hooks/use-play'

const LEVELS: readonly { value: BotDifficulty; label: MessageKey; sub: MessageKey }[] = [
  { value: 'EASY', label: 'play.levelEasy', sub: 'play.levelEasySub' },
  { value: 'NORMAL', label: 'play.levelNormal', sub: 'play.levelNormalSub' },
  { value: 'HARD', label: 'play.levelHard', sub: 'play.levelHardSub' },
]

export type BotLevelSheetProps = {
  open: boolean
  onClose: () => void
  topicName: string
  pending?: boolean
  onStart: () => void
}

/**
 * « Quelle difficulté ? » (`lancer-partie.md` § 1) : partagée par « Lancer un duel » et la recherche sans adversaire.
 * La difficulté choisie reste en mémoire sur l'appareil.
 */
export function BotLevelSheet({ open, onClose, topicName, pending, onStart }: BotLevelSheetProps) {
  const t = useT()
  const level = useBotDifficulty((state) => state.difficulty)
  const setLevel = useBotDifficulty((state) => state.set)
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={t('play.levelTitle')}
      subtitle={topicName}
      footer={
        <Button full loading={pending} onClick={onStart}>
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
  )
}
