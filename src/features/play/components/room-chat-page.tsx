import { roomRecap } from '@joutio/client/chat'
import { opponentPlaceOf, useRoomScreen } from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import { useParams } from 'react-router-dom'
import { ChatScreen } from '@/features/chat'
import { useT } from '@/lib/i18n'
import { selectUserId, useSessionStore } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'

/** Le chat avant la partie, posé sur le salon (route enfant), qui le ferme quand la partie part ou que l'adversaire s'en va. */
export function RoomChatPage() {
  const { roomId = '' } = useParams()
  const t = useT()
  const playerId = useSessionStore(selectUserId) ?? ''
  const { data: room } = useRoomScreen(roomId)
  const back = useBack(ROUTES.room(roomId))
  if (!room?.chat) return null
  const nameOf = (id: string | undefined) => {
    const card = room.players.find(({ player }) => player.playerId === id)
    return card && playerName(card.player, t)
  }
  return (
    <ChatScreen
      place={{ roomId }}
      chat={room.chat}
      playerId={playerId}
      names={{ me: nameOf(playerId) ?? '', opponent: nameOf(opponentPlaceOf(room.state, playerId)?.playerId) ?? t('topic.opponent') }}
      recap={roomRecap(room, t)}
      back={t('room.title')}
      onBack={back}
    />
  )
}
