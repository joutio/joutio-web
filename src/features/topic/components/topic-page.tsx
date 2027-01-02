import { useTopicScreen } from '@joutio/client/topics'
import { CheckIcon, DotsThreeIcon, FlagIcon, HeartIcon, LightningIcon, PencilSimpleIcon, ShareNetworkIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useGuest } from '@/features/me'
import { DuelSheet } from '@/features/play'
import { useShare } from '@/features/share'
import { TabNav } from '@/features/shell'
import { useLanguageStore, useT, type MessageKey } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, Dialog, EmptyState, BarButton, Segmented, Menu, ParallaxScreen, Pill, ProgressBar, Screen, Skeleton, Stat, TabPanel, tokens } from '@/ui'
import { useFollowTopic } from '../hooks/use-topic'
import { formatNumber } from '../lib/format'
import { BoardTab, GamesTab, ProgressTab } from './topic-tabs'
import { errorText } from '@/shared/error'

// MVP : le Mur reste désactivé (`fiche-sujet.md` § 2, 2026-11-07).
const TABS: readonly { value: Tab; label: MessageKey }[] = [
  { value: 'games', label: 'topic.tabGames' },
  { value: 'board', label: 'topic.tabBoard' },
  { value: 'progress', label: 'topic.tabProgress' },
]
type Tab = 'games' | 'board' | 'progress'

function Loading() {
  const t = useT()
  return (
    <div className="grid gap-3 px-4" aria-label={t('home.loading')}>
      <Skeleton shape="row" />
      <Skeleton shape="card" />
      <Skeleton shape="card" />
    </div>
  )
}

/** Questions jouées : la part du sujet déjà vue en duel, et ce qui reste à découvrir (carte sans titre, 2026-11-07). */
function PlayedQuestions({ done, total }: { done: number; total: number }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const left = Math.max(0, total - done)
  const questions = (count: number) => t(count > 1 ? 'topic.questionsMany' : 'topic.questionsOne', { count: formatNumber(count, language) })
  return (
    <div className="grid gap-2 rounded-jo-lg bg-jo-surface p-4">
      <ProgressBar label={t('topic.played', { done: formatNumber(done, language), total: questions(total) })} value={total > 0 ? Math.round((done / total) * 100) : 0} showValue />
      <span className="jo-type-caption text-jo-muted">{left === 0 ? t('topic.allPlayed') : t('topic.leftToPlay', { count: questions(left) })}</span>
    </div>
  )
}

/**
 * Fiche sujet (`design/specs/screens/fiche-sujet.md`, lab `/screens/fiche-sujet?view=compact`) : image en parallaxe,
 * catégorie en `Pill` d'univers, actions et chiffres du sujet, onglets Parties, Classement et Progression. Le partage
 * devient « Copier le lien » (`web.md`). « Lancer un duel » ouvre la feuille des quatre modes (`lancer-partie.md`).
 * Un invité s'entraîne et lit le classement : ni suivi, ni parties, ni progression.
 */
export function TopicPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const { topicId = '' } = useParams()
  const screen = useTopicScreen(topicId)
  const follow = useFollowTopic(topicId)
  const askAccount = useGuest()
  const [tab, setTab] = useTabParam<Tab>(['games', 'board', 'progress'], 'games')
  const [unfollowOpen, setUnfollowOpen] = useState(false)
  const [duelOpen, setDuelOpen] = useState(false)

  const data = screen.data
  // Nom et description déjà dans la langue du joueur (servis par l'écran).
  const name = data?.name ?? ''
  const category = data?.category ?? 'GENERAL'
  const followed = data?.following ?? false
  // Sujet fermé (repassé en brouillon) : les nouveaux départs de partie sont désactivés.
  const playable = data !== undefined && !data.closed
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.topics, { replace: true }))

  const toggleFollow = () => {
    if (!data || follow.isPending) return
    if (askAccount) return askAccount('follow')
    if (followed) setUnfollowOpen(true)
    else void follow.mutate(true)
  }
  const [menuOpen, setMenuOpen] = useState(false)
  const share = useShare()
  const shareTopic = () => {
    if (!data) return
    share({ kind: 'topic', id: topicId, title: t('share.topicTitle'), text: t('share.topicText', { topic: name }) })
  }

  if (screen.isError) {
    return (
      <Screen bottomNav={<TabNav active="topics" />}>
        <EmptyState
          className="pt-24"
          icon={WarningCircleIcon}
          title={t('topic.errorTitle')}
          description={errorText(screen.error)}
          action={
            <div className="flex justify-center gap-3">
              <Button variant="gray" tone="neutral" onClick={back}>
                {t('topic.back')}
              </Button>
              <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
                {t('common.retry')}
              </Button>
            </div>
          }
        />
      </Screen>
    )
  }

  const stats = [
    ...(askAccount ? [] : [{ label: t('topic.mastery'), value: data ? tokens.tier[data.mastery.tier].label : '—' }]),
    { label: t('topic.followers'), value: data ? formatNumber(data.followers, language) : '—' },
    { label: t('topic.questions'), value: data ? formatNumber(data.questions, language) : '—' },
  ]

  return (
    <ParallaxScreen
      image={data?.bannerUrl ?? undefined}
      title={name}
      official={data?.official ?? false}
      eyebrow={data ? <Pill category={category}>{tokens.category[category].label}</Pill> : undefined}
      back={t('nav.topics')}
      onBack={back}
      actions={
        <>
          {data && data.actions.length > 0 && (
            <BarButton icon={PencilSimpleIcon} label={t('topic.edit')} onClick={() => void navigate(ROUTES.myTopic(topicId), { state: { from: 'topic' } })} />
          )}
          <BarButton icon={ShareNetworkIcon} label={t('profile.share')} onClick={shareTopic} />
          {data && <BarButton icon={DotsThreeIcon} label={t('player.more')} onClick={() => setMenuOpen(true)} />}
        </>
      }
      intro={
        <div className="grid gap-3">
          {/* Description du sujet, sous le titre de l'image (2026-11-13), saisie dans l'atelier. */}
          {data?.description && <p className="jo-type-body m-0 whitespace-pre-line text-jo-muted">{data.description}</p>}
          <div className="grid grid-cols-[65fr_35fr] gap-2">
            <Button full icon={LightningIcon} disabled={!playable || follow.isPending} onClick={() => setDuelOpen(true)}>
              {t(askAccount ? 'guest.train' : 'topic.duel')}
            </Button>
            <Button
              full
              icon={followed ? CheckIcon : undefined}
              variant={followed ? 'gray' : 'tinted'}
              tone={followed ? 'neutral' : 'accent'}
              disabled={!data}
              aria-pressed={followed}
              loading={follow.isPending}
              onClick={toggleFollow}
            >
              {t(followed ? 'topic.followed' : 'topic.follow')}
            </Button>
          </div>
          {data?.closed && <p className="jo-type-callout text-jo-muted">{t('topic.draft')}</p>}
          <div className={askAccount ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-3 gap-2'}>
            {data ? stats.map((stat) => <Stat key={stat.label} {...stat} compact />) : stats.map((stat) => <Skeleton key={stat.label} shape="card" className="h-[76px]" />)}
          </div>
          {data && !askAccount && <PlayedQuestions done={data.playedQuestions} total={data.questions} />}
        </div>
      }
      sticky={
        askAccount ? undefined : <div className="px-4 py-2">
          <Segmented tabs label={t('topic.tabs')} options={TABS.map((item) => ({ value: item.value, label: t(item.label) }))} value={tab} onChange={setTab} scrollable />
        </div>
      }
      bottomNav={<TabNav active="topics" />}
      overlay={
        <>
        {menuOpen && (
          <div className="absolute inset-0 z-20" onClick={() => setMenuOpen(false)}>
            <Menu
              className="absolute top-[calc(var(--jo-safe-top,0px)+var(--jo-size-top-bar))] right-3 origin-top-right"
              items={[
                {
                  label: t('topicReport.action'),
                  icon: FlagIcon,
                  onClick: () => void navigate(ROUTES.reportTopic(topicId)),
                },
              ]}
            />
          </div>
        )}
        {data && <DuelSheet open={duelOpen} onClose={() => setDuelOpen(false)} topic={{ topicId, name, category }} startStep={askAccount && 'training'} direct={askAccount !== undefined} />}
        <Dialog
          open={unfollowOpen}
          onClose={() => setUnfollowOpen(false)}
          title={t('topic.unfollowTitle', { name })}
          message={t('topic.unfollowText')}
          icon={HeartIcon}
          tone="danger"
          actions={[
            {
              label: t('topic.unfollow'),
              tone: 'destructive',
              onClick: () => {
                setUnfollowOpen(false)
                void follow.mutate(false)
              },
            },
            { label: t('topic.cancel'), variant: 'plain', onClick: () => setUnfollowOpen(false) },
          ]}
        />
        </>
      }
    >
      <div className="flex grow flex-col pt-1">
        {!data ? (
          <Loading />
        ) : askAccount ? (
          <div className="pb-8">
            <BoardTab topicId={topicId} rows={data.leaderboard} me={null} />
          </div>
        ) : (
          <TabPanel
            className="*:pb-8"
            value={tab}
            pages={[
              { value: 'games', content: <GamesTab topicId={topicId} games={data.recentGames} total={data.totalGames} /> },
              { value: 'board', content: <BoardTab topicId={topicId} rows={data.leaderboard} me={data.me} /> },
              { value: 'progress', content: <ProgressTab topicId={topicId} topicName={name} mastery={data.mastery} titles={data.titles} /> },
            ]}
          />
        )}
      </div>
    </ParallaxScreen>
  )
}
