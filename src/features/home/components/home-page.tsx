import { contentOfPages } from '@joutio/client/core'
import { useFollowedTopicsScreen, useHomeScreen, useShellScreen } from '@joutio/client/home'
import type { TopicCategory, TopicItem } from '@joutio/client/topics'
import { CompassIcon, FireIcon, GearSixIcon, MagnifyingGlassIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { NotificationBell } from '@/features/notifications'
import { TabNav } from '@/features/shell'
import { CreateTopicButton, MyTopicsList } from '@/features/workshop'
import { useT } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useTabParam } from '@/shared/use-tab-param'
import { tierOf } from '@/shared/tier'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  FeedFooter,
  IconButton,
  Segmented,
  TabsScrollView,
  Logo,
  PlayerName,
  Pill,
  Rail,
  Screen,
  SectionHeader,
  Skeleton,
  StickyBar,
  TopicCard,
  TopicRow,
  TopTen,
  TOP_TEN_CARD_WIDTH,
  tokens,
} from '@/ui'
import { useAppBanner } from './app-banner'
import { errorText } from '@/shared/error'

const LANDSCAPE_WIDTH = 240

type Tab = 'for-you' | 'followed' | 'creation'
const TABS: readonly Tab[] = ['for-you', 'followed', 'creation']

const imageOf = (topic: TopicItem) => topic.bannerUrl ?? undefined

function useOpenTopic() {
  const navigate = useNavigate()
  return (topic: TopicItem) => void navigate(ROUTES.topic(topic.topicId))
}

/** Rail de cartes paysage, sans « Tout voir » (2026-11-13 : la sélection est courte, le catalogue est dans Sujets). */
function TopicRail({ title, topics }: { title: string; topics: TopicItem[] }) {
  const open = useOpenTopic()
  return (
    <section className="grid gap-3">
      <SectionHeader className="px-4" title={title} />
      <Rail itemWidth={LANDSCAPE_WIDTH} label={title}>
        {topics.map((topic) => (
          <TopicCard key={topic.topicId} title={topic.name} official={topic.official} category={topic.category} image={imageOf(topic)} onClick={() => open(topic)} />
        ))}
      </Rail>
    </section>
  )
}

function ForYou({ trending, fresh }: { trending: TopicItem[]; fresh: TopicItem[] }) {
  const t = useT()
  const navigate = useNavigate()
  const open = useOpenTopic()
  const seeAll = () => void navigate(ROUTES.topics)
  return (
    <>
      {trending.length > 0 && (
        <TopTen
          title={t('home.topTen')}
          topics={trending.map((topic) => ({ title: topic.name, category: topic.category, image: imageOf(topic), official: topic.official }))}
          onSelect={(_, rank) => {
            const topic = trending[rank - 1]
            if (topic) open(topic)
          }}
          onSeeAll={seeAll}
        />
      )}
      {fresh.length > 0 && <TopicRail title={t('home.newTopics')} topics={fresh} />}
    </>
  )
}

/**
 * Sujets suivis (`useFollowedTopicsScreen`), en pages, filtrés par les puces des univers suivis. Sans aucun suivi
 * (`total` à 0), l'invitation à explorer remplace la liste.
 */
function Followed() {
  const t = useT()
  const navigate = useNavigate()
  const open = useOpenTopic()
  const [selected, setSelected] = useState<TopicCategory[]>([])
  const list = useFollowedTopicsScreen({ categories: selected })
  const first = list.data?.pages[0]
  const topics = contentOfPages(list.data?.pages, (page) => page.topics)
  const toggle = (category: TopicCategory) => setSelected(selected.includes(category) ? selected.filter((item) => item !== category) : [...selected, category])

  if (list.isError && !list.isFetchNextPageError) return <HomeError error={list.error} retrying={list.isRefetching} onRetry={() => void list.refetch()} />
  if (first?.total === 0)
    return (
      <EmptyState
        className="flex-1"
        icon={CompassIcon}
        title={t('home.followedEmptyTitle')}
        description={t('home.followedEmptyText')}
        action={<Button onClick={() => void navigate(ROUTES.topics)}>{t('home.explore')}</Button>}
      />
    )
  return (
    <div className="grid min-w-0 gap-3 pt-4 pb-8">
      <div className="jo-no-scrollbar -my-1.5 flex gap-2 overflow-x-auto overscroll-x-contain px-4 py-1.5">
        <Chip selected={selected.length === 0} className="flex-none" onClick={() => setSelected([])}>
          {t('home.all')}
        </Chip>
        {(first?.universes ?? []).map(({ category }) => (
          <Chip key={category} selected={selected.includes(category)} className="flex-none" onClick={() => toggle(category)}>
            {tokens.category[category].label}
          </Chip>
        ))}
      </div>
      {list.isPending ? (
        <div className="grid gap-3 px-4" aria-label={t('home.loading')}>
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} shape="row" />
          ))}
        </div>
      ) : (
        <>
          <div className="mx-4 overflow-hidden rounded-jo-lg bg-jo-surface">
            {topics.map((topic, index) => (
              <TopicRow
                key={topic.topicId}
                title={topic.name}
                official={topic.official}
                category={topic.category}
                pictogram={topic.pictogramUrl ?? undefined}
                image={imageOf(topic)}
                last={index === topics.length - 1}
                onClick={() => open(topic)}
              />
            ))}
          </div>
          <FeedFooter className="mx-4" {...feedFooterProps(list)} endLabel={t('home.followedEnd')} />
        </>
      )}
    </div>
  )
}

/** Échec de lecture d'un onglet : il remplace la vue, jamais au-dessus d'anciennes sections. */
function HomeError({ error, retrying, onRetry }: { error: unknown; retrying: boolean; onRetry: () => void }) {
  const t = useT()
  return (
    <EmptyState
      className="flex-1"
      icon={WarningCircleIcon}
      title={t('home.errorTitle')}
      description={errorText(error)}
      action={
        <Button loading={retrying} onClick={onRetry}>
          {t('common.retry')}
        </Button>
      }
    />
  )
}

/** Onglet Pour toi : Top 10 des tendances et nouveaux sujets (`HomeScreen`). */
function ForYouTab({ home }: { home: ReturnType<typeof useHomeScreen> }) {
  const t = useT()
  const navigate = useNavigate()
  const data = home.data
  if (home.isError) return <HomeError error={home.error} retrying={home.isRefetching} onRetry={() => void home.refetch()} />
  if (data && data.trending.length === 0 && data.fresh.length === 0)
    return (
      <EmptyState
        className="flex-1"
        icon={CompassIcon}
        title={t('home.emptyTitle')}
        description={t('home.emptyText')}
        action={<Button onClick={() => void navigate(ROUTES.topics)}>{t('home.explore')}</Button>}
      />
    )
  return <div className="grid gap-8 pt-4 pb-8">{data ? <ForYou trending={data.trending} fresh={data.fresh} /> : <Loading />}</div>
}

const SKELETON_SECTIONS = [
  { width: TOP_TEN_CARD_WIDTH, className: 'h-[229px] flex-none' },
  { width: LANDSCAPE_WIDTH, className: 'flex-none' },
] as const

function Loading() {
  const t = useT()
  return (
    <div className="grid gap-6" aria-label={t('home.loading')}>
      {SKELETON_SECTIONS.map(({ width, className }, section) => (
        <div key={section} className="grid gap-3 px-4">
          <Skeleton width={160} />
          <div className="flex gap-3 overflow-hidden">
            <Skeleton shape="card" width={width} className={className} />
            <Skeleton shape="card" width={width} className={className} />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Accueil (`design/specs/screens/accueil.md`, lab `/screens/accueil?view=compact`) : barre fixe (logo, recherche,
 * cloche), bonjour + rang + série qui défilent, onglets « Pour toi » / « Suivis » / « Création » collés sous la barre. Une fois
 * collés, « Bonjour X » apparaît dans la barre. Toucher Accueil dans la bottom nav remonte en haut.
 */
export function HomePage() {
  const appBanner = useAppBanner()
  const t = useT()
  const navigate = useNavigate()
  const home = useHomeScreen()
  const moderation = useShellScreen().data?.moderationBadge
  const [tab, setTab] = useTabParam(TABS, 'for-you')
  const [stuck, setStuck] = useState(false)
  const { anchor, toThreshold, toTop } = useStickyAnchor()
  const changeTab = (next: Tab) => {
    // L'onglet est dans l'URL (`/?tab=creation`) : le retour de l'atelier rouvre Création.
    setTab(next)
    toThreshold()
  }

  const pseudonym = home.data?.pseudonym
  const premium = home.data?.premium === true
  const greeting = pseudonym ? t('home.hello', { name: pseudonym }) : t('home.helloAnonymous')
  const rating = home.data?.rating ?? null
  const tier = rating !== null ? tierOf(rating) : undefined
  const streak = home.data?.streak ?? 0

  return (
    <Screen
      banner={appBanner}
      header={
        <header className="grid min-h-[var(--jo-size-top-bar)] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pr-3 pl-4">
          {/* Au scroll, le salut monte dans la barre et prend la place du logo (`accueil.md` § 7). */}
          <div className="grid min-w-0 items-center">
            <span aria-hidden={stuck} className={`jo-transition col-start-1 row-start-1 ${stuck ? 'pointer-events-none -translate-y-2 opacity-0' : 'opacity-100'}`}>
              <Logo variant="lockup" size={28} />
            </span>
            <span aria-hidden={!stuck} className={`jo-transition col-start-1 row-start-1 min-w-0 ${stuck ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0'}`}>
              <PlayerName name={greeting} premium={premium} className="jo-type-headline" />
            </span>
          </div>
          <div className="flex items-center gap-2 justify-self-end">
            <IconButton icon={MagnifyingGlassIcon} label={t('home.search')} variant="plain" tone="neutral" onClick={() => void navigate(ROUTES.search)} />
            <NotificationBell />
            <IconButton icon={GearSixIcon} label={t('profile.settings')} variant="plain" tone="neutral" onClick={() => void navigate(ROUTES.settings, { state: { from: 'home' } })} />
          </div>
        </header>
      }
      bottomNav={<TabNav active="home" onReselect={toTop} />}
      floating={tab === 'creation' ? <CreateTopicButton /> : undefined}
    >
      <div className="flex min-h-full flex-col">
        <div className="grid gap-2 px-4 pt-3 pb-2">
          <PlayerName as="h1" name={greeting} premium={premium} badgeSize={22} className="jo-type-title-2" />
          {(tier || streak > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              {tier && rating !== null && (
                <Badge variant="tier" tier={tier}>
                  {t('common.dotPair', { a: tokens.tier[tier].label, b: rating })}
                </Badge>
              )}
              {/* Série de jours actifs en cours (`HomeScreen.streak`). */}
              {streak > 0 && <Pill icon={FireIcon}>{t(streak > 1 ? 'home.streakMany' : 'home.streakOne', { count: streak })}</Pill>}
            </div>
          )}
        </div>
        <div ref={anchor} />
        <StickyBar className="px-4 py-2" onStuckChange={setStuck}>
          <Segmented tabs
            label={t('home.tabs')}
            options={[
              { value: 'for-you', label: t('home.forYou') },
              { value: 'followed', label: t('home.followed') },
              { value: 'creation', label: t('home.creation'), badge: moderation },
            ]}
            value={tab}
            onChange={changeTab}
          />
        </StickyBar>
        {/* Au moins la place restante, pour balayer aussi sous une page courte. */}
        <TabsScrollView
          className="shrink-0 grow"
          value={tab}
          onChange={changeTab}
          pages={[
            { value: 'for-you', content: <ForYouTab home={home} /> },
            { value: 'followed', content: <Followed /> },
            {
              value: 'creation',
              content: (
                <div className="pt-4 pb-8">
                  <MyTopicsList />
                </div>
              ),
            },
          ]}
        />
      </div>
    </Screen>
  )
}
