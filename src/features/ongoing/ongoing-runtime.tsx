import { useShellScreen } from '@joutio/client/home'
import { useContext, type ReactNode } from 'react'
import { matchPath, useLocation, useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { Banner, GlobalBannerContext, TopicVisual } from '@/ui'

/**
 * Reprendre une partie (`etats-systeme.md`, repris du mobile) : les parties en cours de la coque (`activeGames`),
 * relues sur le signal `GAMES` du fil. Le bandeau « Partie en cours » (sujet, Rejoindre) prend la place globale ; la
 * bannière de connexion l'emporte, sauf sur le Résultat, qui ne la montre pas. Sans redirection automatique ; il disparaît dans l'arène de cette partie.
 */
export function OngoingRuntime({ children }: { children: ReactNode }) {
  const t = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const activeGames = useShellScreen().data?.activeGames ?? []

  // La plus ancienne d'abord ; pas dans l'arène de cette même partie.
  const game = [...activeGames].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).find((item) => !location.pathname.startsWith(ROUTES.game(item.gameId)))
  // Le Résultat est trop dense pour la bande de connexion (`etats-systeme.md`) ; ses pages posées dessus la gardent.
  const connection = useContext(GlobalBannerContext)
  const connectionBanner = matchPath('/games/:gameId/result', location.pathname) ? null : connection
  const banner =
    connectionBanner ??
    (game ? <Banner tone="live" visual={<TopicVisual category={game.topic.category} pictogram={game.topic.pictogramUrl ?? undefined} image={game.topic.bannerUrl ?? undefined} />} title={t('ongoing.title')} message={game.topic.name} action={{ label: t('ongoing.join'), onClick: () => void navigate(ROUTES.game(game.gameId)) }} /> : null)

  return <GlobalBannerContext.Provider value={banner}>{children}</GlobalBannerContext.Provider>
}
