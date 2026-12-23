import { useSessionScreen } from '@joutio/client/account'
import { calendarOf, streakHint, useStreakScreen, weekOf } from '@joutio/client/player'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { micahEntry, withStyle } from '@/features/settings'
import { TabNav } from '@/features/shell'
import { formatNumber } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { avatarOptionsOf, useAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, MobileTopBar, RewardCard, Screen, Skeleton, Stat, Streak, StreakCalendar } from '@/ui'

/**
 * Série (`profil.md` § 2) : compteur et semaine, En cours / Record / Jours actifs, calendrier du mois et récompense
 * Micah en lecture seule (`StreakScreen`). Un jour compte dès qu'un duel entre joueurs est terminé ; un jour manqué
 * remet à zéro.
 */
export function StreakPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const activity = useStreakScreen()
  const session = useSessionScreen().data
  const data = activity.data
  // Aperçu de Micah à partir de mon avatar, comme les cartes de l'éditeur.
  const player = session?.player ?? null
  const preview = useAvatar(avatarOptionsOf(withStyle(player?.avatar ?? null, 'MICAH')), player?.playerId ?? '')
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.me, { replace: true }))
  // Micah se porte débloqué par le badge, ou avec Premium.
  const premium = session?.premium != null
  const micah = data ? micahEntry(data.micah, { usable: data.micah.unlocked || premium, active: data.micah.worn }, t, language) : undefined

  return (
    <Screen header={<MobileTopBar variant="inline" back={t('nav.profile')} title={t('profile.streak')} onBack={back} />} bottomNav={<TabNav active="profile" />}>
      <div className="grid gap-4 px-4 pt-1 pb-8">
        {activity.isPending ? (
          <>
            <Skeleton shape="card" />
            <Skeleton shape="card" className="h-72" />
          </>
        ) : activity.isError || !data ? (
          <EmptyState
            icon={WarningCircleIcon}
            title={t('streak.error')}
            description={t('home.errorText')}
            action={
              <Button loading={activity.isRefetching} onClick={() => void activity.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : (
          <>
            <div className="rounded-jo-lg bg-jo-surface p-4">
              <Streak count={data.currentStreak} hint={streakHint(data, t, new Date())} week={weekOf(data, new Date())} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label={t('streak.current')} value={formatNumber(data.currentStreak, language)} tone="accent" compact />
              <Stat label={t('streak.best')} value={formatNumber(data.longestStreak, language)} compact />
              <Stat label={t('streak.activeDays')} value={formatNumber(data.totalActiveDays, language)} compact />
            </div>
            <div className="rounded-jo-lg bg-jo-surface p-4">
              <StreakCalendar {...calendarOf(data, t, language, new Date())} />
            </div>
            {micah && <RewardCard title={micah.title} state={micah.state} rule={micah.rule} progress={micah.progress} progressLabel={micah.progressLabel} image={preview} />}
          </>
        )}
      </div>
    </Screen>
  )
}
