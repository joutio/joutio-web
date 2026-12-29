import { contentOfPages } from '@joutio/client/core'
import {
  MODERATION_PLAYER_SORTS,
  moderationPlayerFilterCount,
  moderationPlayerQuery,
  moderationPlayerSummary,
  NO_MODERATION_PLAYER_FILTER,
  staffPlayerName,
  useModerationPlayersScreen,
  type AdminUserRow,
} from '@joutio/client/moderation'
import { ArrowsDownUpIcon, CheckCircleIcon, CrownSimpleIcon, FlagIcon, MagnifyingGlassIcon, ProhibitIcon, ShieldCheckIcon, SlidersHorizontalIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useDebounced } from '@/shared/use-debounced'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import { Button, Chip, EmptyState, FeedFooter, IconButton, MobileSheet, PlayerRow, Screen, SearchField, Skeleton } from '@/ui'
import { usePlayerFilters } from '../hooks/use-player-filters'
import { PlayerFiltersForm } from './player-filters-form'

function Player({ account, player, last }: AdminUserRow & { last: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const src = usePlayerAvatar(player ?? undefined)
  return (
    <PlayerRow
      name={staffPlayerName(account.status, player?.pseudonym, t)}
      premium={player?.premium}
      src={src}
      sub={moderationPlayerSummary(account, t)}
      reports={account.openReports}
      chevron
      last={last}
      onClick={() => void navigate(ROUTES.moderationPlayer(account.userId))}
    />
  )
}

/**
 * Modération › Joueurs (`design/specs/screens/moderation.md` § 3) : tous les joueurs de Joutio, comme l'onglet Sujets montre
 * tous les sujets. La pastille d'une ligne dit ce qu'il y a à traiter ; les filtres et la recherche se cumulent.
 */
export function ModerationPlayersPage() {
  const t = useT()
  const back = useBack(ROUTES.moderation)
  const [typed, setTyped] = useState('')
  const q = useDebounced(typed.trim())
  const { filter, sort, changeFilter, changeSort, reset } = usePlayerFilters()
  const [sheetOpen, setSheetOpen] = useState(false)
  const { anchor, toThreshold } = useStickyAnchor()
  useEffect(toThreshold, [q, filter, sort, toThreshold])
  const list = useModerationPlayersScreen({ ...(q && { q }), ...moderationPlayerQuery(filter), sort })
  // Un échec de chargement ou de rafraîchissement remplace la liste ; seul l'échec de la page suivante la garde.
  const failed = list.isError && !list.isFetchNextPageError
  // Un joueur signalé entre deux pages remonte dans l'ordre et peut revenir : une seule ligne par joueur.
  const players = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page).map((row) => [row.account.userId, row])).values()], [list.data])
  const count = failed ? 0 : (list.data?.pages[0]?.totalElements ?? 0)
  const countLabel = t(count > 1 ? 'moderation.playersMany' : 'moderation.playersOne', { count })
  const active = moderationPlayerFilterCount(filter)
  // Rien n'attend : ni un autre mot ni d'autres filtres n'y changeraient rien.
  const nothingToDo = q === '' && filter.reports === 'open' && active === 1

  const content = () => {
    if (list.isPending)
      return (
        <div className="grid gap-3 px-4 pt-1 pb-8" aria-label={t('common.loading')}>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} shape="row" />
          ))}
        </div>
      )
    if (failed)
      return (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.playersError')}
          description={errorText(list.error)}
          action={
            <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (players.length === 0)
      return (
        <EmptyState
          className="flex-1"
          icon={nothingToDo ? CheckCircleIcon : MagnifyingGlassIcon}
          title={t(nothingToDo ? 'moderation.todoEmptyTitle' : 'social.noPlayer')}
          description={t(nothingToDo ? 'moderation.playersTodoText' : 'moderation.playersNotFoundText')}
          action={
            <Button
              onClick={() => {
                reset()
                setTyped('')
              }}
            >
              {t(nothingToDo ? 'moderation.seeAllPlayers' : 'topics.reset')}
            </Button>
          }
        />
      )
    return (
      <div className="px-4 pt-1 pb-8">
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          {players.map((row, index) => (
            <Player key={row.account.userId} {...row} last={index === players.length - 1} />
          ))}
        </div>
        <FeedFooter {...feedFooterProps(list)} endLabel={t('social.end')} />
      </div>
    )
  }

  return (
    <Screen
      back={t('moderation.title')}
      title={t('search.players')}
      onBack={back}
      intro={<div ref={anchor} />}
      sticky={
        <div className="jo-search-row px-4 py-2">
          <SearchField value={typed} onChange={setTyped} placeholder={t('moderation.playersSearch')} label={t('moderation.playersSearch')} onCancel={() => setTyped('')} />
          <div className="jo-search-aside">
            <IconButton icon={SlidersHorizontalIcon} label={t('topics.filters')} variant="gray" tone="neutral" badge={active || undefined} onClick={() => setSheetOpen(true)} />
          </div>
        </div>
      }
      overlay={
        <MobileSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={t('topics.filters')}
          footer={
            <Button full onClick={() => setSheetOpen(false)}>
              {t('topics.show', { count: countLabel })}
            </Button>
          }
          action={
            <Button variant="plain" size="S" onClick={reset}>
              {t('topics.reset')}
            </Button>
          }
        >
          <PlayerFiltersForm filter={filter} onFilter={changeFilter} sort={sort} onSort={changeSort} />
        </MobileSheet>
      }
    >
      <div className="jo-no-scrollbar -my-1.5 flex flex-none gap-2 overflow-x-auto overscroll-x-contain px-4 py-1.5">
        <Chip selected={active === 0} className="flex-none" onClick={() => changeFilter(NO_MODERATION_PLAYER_FILTER)}>
          {t('home.all')}
        </Chip>
        <Chip icon={FlagIcon} selected={filter.reports === 'open'} className="flex-none" onClick={() => changeFilter({ ...filter, reports: filter.reports === 'open' ? 'all' : 'open' })}>
          {t('workshop.todo')}
        </Chip>
        <Chip icon={ProhibitIcon} selected={filter.state === 'suspended'} className="flex-none" onClick={() => changeFilter({ ...filter, state: filter.state === 'suspended' ? 'all' : 'suspended' })}>
          {t('moderation.playersSuspended')}
        </Chip>
        <Chip icon={CrownSimpleIcon} selected={filter.premium} className="flex-none" onClick={() => changeFilter({ ...filter, premium: !filter.premium })}>
          {t('premium.title')}
        </Chip>
        <Chip icon={ShieldCheckIcon} selected={filter.staff} className="flex-none" onClick={() => changeFilter({ ...filter, staff: !filter.staff })}>
          {t('moderation.staff')}
        </Chip>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-3">
        <span className="jo-type-callout text-jo-muted">{countLabel}</span>
        <Chip icon={ArrowsDownUpIcon} className="flex-none" onClick={() => setSheetOpen(true)}>
          {t(MODERATION_PLAYER_SORTS.find(({ value }) => value === sort)?.label ?? 'moderation.sortRecent')}
        </Chip>
      </div>
      {content()}
    </Screen>
  )
}
