import { calendarOf, streakHint, useStreakScreen, weekOf } from '@joutio/client/player'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { formatNumber } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { Button, EmptyState, SectionHeader, Skeleton, Stat, Streak, StreakCalendar } from '@/ui'
import { errorText } from '@/shared/error'

/**
 * Onglet Série (`profil.md` § 2) : compteur et semaine, En cours / Record / Jours actifs et calendrier du mois
 * (`StreakScreen`). Un jour compte dès qu'un duel entre joueurs est terminé ; un jour
 * manqué remet à zéro.
 */
export function StreakTab() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const activity = useStreakScreen()
  const data = activity.data

  return (
    <div className="grid gap-6 px-4 pt-1 pb-8">
      {activity.isPending ? (
        <>
          <Skeleton shape="card" />
          <Skeleton shape="card" className="h-72" />
        </>
      ) : activity.isError || !data ? (
        <EmptyState
          icon={WarningCircleIcon}
          title={t('streak.error')}
          description={errorText(activity.error)}
          action={
            <Button loading={activity.isRefetching} onClick={() => void activity.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <>
          <section className="grid gap-3">
            <SectionHeader title={t('profile.streak')} />
            <div className="rounded-jo-lg bg-jo-surface p-4">
              <Streak count={data.currentStreak} hint={streakHint(data, t, new Date())} week={weekOf(data, new Date())} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label={t('streak.current')} value={formatNumber(data.currentStreak, language)} tone="accent" compact />
              <Stat label={t('streak.best')} value={formatNumber(data.longestStreak, language)} compact />
              <Stat label={t('streak.activeDays')} value={formatNumber(data.totalActiveDays, language)} compact />
            </div>
          </section>
          <section className="grid gap-3">
            <SectionHeader title={t('profile.calendar')} />
            <div className="rounded-jo-lg bg-jo-surface p-4">
              <StreakCalendar {...calendarOf(data, t, language, new Date())} />
            </div>
          </section>
        </>
      )}
    </div>
  )
}
