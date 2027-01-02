import { resultRecap } from '@joutio/client/chat'
import { useResultScreen } from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChatScreen } from '@/features/chat'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'

/** Le même chat après la partie, posé sur le résultat (route enfant). */
export function ResultChatPage() {
  const { gameId = '' } = useParams()
  const t = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const { data } = useResultScreen(gameId)
  const back = useBack(ROUTES.result(gameId))
  // Ouvert par une notification, l'écran d'avant n'est pas le résultat : le retour y mène quand même.
  const notified = (location.state as { from?: string } | null)?.from === 'notifications'
  if (!data?.chat) return null
  return (
    <ChatScreen
      place={{ gameId }}
      chat={data.chat}
      playerId={data.me.player.playerId}
      names={{ me: playerName(data.me.player, t), opponent: data.opponent ? playerName(data.opponent.player, t) : t('topic.opponent') }}
      recap={resultRecap(data, t)}
      back={t('pending.result')}
      onBack={() => (notified ? void navigate(ROUTES.result(gameId), { replace: true }) : back())}
    />
  )
}
