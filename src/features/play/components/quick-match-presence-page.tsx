import { useQuickMatch, useUpdateQuickMatchPreferences } from '@joutio/client/home'
import type { TopicItem } from '@joutio/client/topics'
import { DiceFiveIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { PlayerSeekerCard } from '@/features/quick-match'
import { TopicPickerSheet } from '@/features/topics'
import { useT } from '@/lib/i18n'
import { toastError } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { ListRow, Screen, SectionHeader } from '@/ui'

/** Ma présence (`jouer.md`), posée sur Jouer qui reste monté : être visible ou non, mon sujet, et la carte que les autres reçoivent. */
export function QuickMatchPresencePage() {
  const t = useT()
  const back = useBack(ROUTES.quickMatch)
  const mine = useQuickMatch()
  const update = useUpdateQuickMatchPreferences()
  const [picking, setPicking] = useState(false)
  const visible = mine?.visible ?? false
  const topic = mine?.topic ?? null
  const change = (next: { visible: boolean; topicId: string | null }) => update.mutate({ body: next }, { onError: (error) => toastError(error, t('quickMatch.presenceError')) })
  const toggling = update.isPending && update.variables.body.visible !== visible
  const pick = (next: TopicItem | null) => {
    setPicking(false)
    change({ visible, topicId: next?.topicId ?? null })
  }
  return (
    <div className="absolute inset-0 z-30">
      <Screen
        title={t('quickMatch.presence')}
        back={t('quickMatch.title')}
        onBack={back}
        compact
        overlay={
          <TopicPickerSheet open={picking} onClose={() => setPicking(false)} title={t('quickMatch.pickTitle')} subtitle={t('quickMatch.pickText')} onPick={pick} onRandom={() => pick(null)} />
        }
      >
        <div className="grid gap-6 px-4 pt-2 pb-6">
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            <ListRow
              icon={visible ? EyeIcon : EyeSlashIcon}
              label={t('quickMatch.visibleSwitch')}
              sub={t(visible ? 'quickMatch.visibleOn' : 'quickMatch.visibleOff')}
              control="toggle"
              on={visible}
              loading={toggling}
              disabled={!mine || update.isPending}
              onToggle={(next) => change({ visible: next, topicId: topic?.topicId ?? null })}
            />
            <ListRow
              icon={DiceFiveIcon}
              label={t('quickMatch.myTopic')}
              sub={topic?.name ?? t('quickMatch.random')}
              loading={update.isPending && !toggling}
              disabled={!mine || update.isPending}
              onClick={() => setPicking(true)}
              last
            />
          </div>
          {mine?.card && visible && (
            <section className="grid gap-2">
              <SectionHeader title={t('quickMatch.myCard')} />
              <div className="mx-auto h-[432px] w-full max-w-[392px]">
                <PlayerSeekerCard seeker={mine.card} topic={topic} />
              </div>
            </section>
          )}
        </div>
      </Screen>
    </div>
  )
}
