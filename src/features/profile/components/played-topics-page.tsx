import { contentOfPages } from '@joutio/client/core'
import { usePlayedTopicsScreen } from '@joutio/client/player'
import { ChartLineUpIcon, CrownSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { showPremium } from '@/features/premium'
import { TabNav } from '@/features/shell'
import { formatNumber } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, FeedFooter, MobileTopBar, Screen, Skeleton, TopicRow, tokens } from '@/ui'
import { errorText } from '@/shared/error'

/**
 * Sujets joués (`profil.md` § 2, « Tout voir » de l'onglet Statistiques) : chaque sujet joué avec ses parties, son
 * palier de maîtrise et son XP, paginés par le serveur, puis l'encart Premium pour le détail par sujet.
 */
export function PlayedTopicsPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const topics = usePlayedTopicsScreen()
  const visible = useMemo(() => contentOfPages(topics.data?.pages, (page) => page), [topics.data])
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.me, { replace: true }))

  return (
    <Screen header={<MobileTopBar variant="inline" back={t('nav.profile')} title={t('profile.playedTopics')} onBack={back} />} bottomNav={<TabNav active="profile" />}>
      <div className="grid gap-4 px-4 pt-1 pb-8">
        {topics.isPending ? (
          <>
            <Skeleton shape="row" />
            <Skeleton shape="row" />
            <Skeleton shape="row" />
          </>
        ) : topics.isError && !topics.isFetchNextPageError ? (
          <EmptyState
            icon={WarningCircleIcon}
            title={t('profile.topicsError')}
            description={errorText(topics.error)}
            action={
              <Button loading={topics.isRefetching} onClick={() => void topics.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState icon={ChartLineUpIcon} title={t('profile.noTopicsTitle')} description={t('profile.noStatsText')} />
        ) : (
          <>
            <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
              {visible.map((played, index) => {
                const { topic } = played
                return (
                  <TopicRow
                    key={played.topicId}
                    title={topic?.name ?? t('common.topicGone')}
                    official={topic?.official ?? false}
                    category={topic?.category ?? 'GENERAL'}
                    pictogram={topic?.pictogramUrl ?? undefined}
                    image={topic?.bannerUrl ?? undefined}
                    sub={t('profile.topicSub', {
                      games: t(played.games > 1 ? 'profile.gamesMany' : 'profile.gamesOne', { count: formatNumber(played.games, language) }),
                      tier: tokens.tier[played.tier].label,
                      xp: formatNumber(played.xp, language),
                    })}
                    last={index === visible.length - 1}
                    // Un sujet supprimé n'a plus de fiche.
                    onClick={topic ? () => void navigate(ROUTES.topic(played.topicId)) : undefined}
                  />
                )
              })}
            </div>
            <FeedFooter {...feedFooterProps(topics)} endLabel={t('profile.topicsEnd')} />
            <div className="grid gap-2">
              <p className="jo-type-caption m-0 text-center text-pretty text-jo-muted">{t('profile.premiumDetail')}</p>
              <Button full variant="tinted" icon={CrownSimpleIcon} onClick={() => showPremium()}>
                {t('profile.discoverPremium')}
              </Button>
            </div>
          </>
        )}
      </div>
    </Screen>
  )
}
