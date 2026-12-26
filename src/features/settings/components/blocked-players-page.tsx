import { useBlockedPlayersScreen } from '@joutio/client/account'
import { contentOfPages } from '@joutio/client/core'
import type { PlayerCard } from '@joutio/client/player'
import { ProhibitIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useBlockPlayer } from '@/features/block'
import { usePlayerIdentity } from '@/features/me'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, FeedFooter, PlayerRow, Skeleton } from '@/ui'
import { Group, SettingsScreen } from './settings-screen'
import { errorText } from '@/shared/error'

/**
 * Joueurs bloqués (`reglages.md` § 1, Confidentialité et sécurité ; lab `reglages.tsx`) : un `PlayerRow` par joueur avec
 * « Débloquer », qui retire la ligne une fois accepté ; `EmptyState` quand la liste est vide. L'écran est paginé par le
 * serveur.
 */
export function BlockedPlayersPage() {
  const t = useT()
  const blocked = useBlockedPlayersScreen()
  const players = useMemo(() => contentOfPages(blocked.data?.pages, (page) => page.players), [blocked.data])
  return (
    <SettingsScreen title={t('privacy.blocked')} parent={{ path: ROUTES.settingsPage('privacy'), label: t('settings.privacyCategory') }}>
      {blocked.isPending ? (
        <Skeleton shape="row" />
      ) : blocked.isError && !blocked.isFetchNextPageError ? (
        <EmptyState
          icon={WarningCircleIcon}
          title={t('social.errorTitle')}
          description={errorText(blocked.error)}
          action={
            <Button loading={blocked.isRefetching} onClick={() => void blocked.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : players.length === 0 ? (
        <EmptyState icon={ProhibitIcon} title={t('privacy.blockedEmpty')} description={t('privacy.blockedEmptyText')} />
      ) : (
        <>
          <Group footer={t('privacy.blockedFooter')}>
            {players.map(({ player }, index) => (
              <BlockedRow key={player.playerId} player={player} last={index === players.length - 1} />
            ))}
          </Group>
          <FeedFooter {...feedFooterProps(blocked)} />
        </>
      )}
    </SettingsScreen>
  )
}

function BlockedRow({ player, last }: { player: PlayerCard; last: boolean }) {
  const t = useT()
  const identity = usePlayerIdentity()
  const src = usePlayerAvatar(player)
  const unblock = useBlockPlayer(player)
  return (
    <PlayerRow
      name={player.pseudonym}
      premium={player.premium}
      src={src}
      onClick={() => identity.open(player.playerId)}
      cta={{ label: t('player.unblock'), onClick: () => void unblock.block(false), loading: unblock.isPending }}
      last={last}
    />
  )
}
