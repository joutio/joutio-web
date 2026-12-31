import { chatAlert, messageText, useChatBubble, useSendMessage, type Chat, type ChatPlace } from '@joutio/client/chat'
import { ChatCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { readServerNow } from '@/lib/realtime'
import { showDialog } from '@/shared/dialog'
import { toastError } from '@/shared/error'
import { BarButton, SpeechBubble } from '@/ui'
import { EmoteSheet } from '../components/emote-sheet'

export type ChatOptions = {
  place: ChatPlace
  /** `null` : personne à qui parler, rien ne se montre. */
  chat: Chat | null
  playerId: string
  names: { me: string; opponent: string }
  /** Le chat est ouvert par-dessus l'écran. */
  covered: boolean
  onOpen: () => void
}

/** Le chat vu du salon ou du résultat (`chat.md` § 2) : bouton de la barre, bulles, et l'envoi d'une emote par Interagir. */
export function useChat({ place, chat, playerId, names, covered, onOpen }: ChatOptions) {
  const t = useT()
  const { send, sending } = useSendMessage(place)
  const bubble = useChatBubble(chat, playerId, { active: !covered, serverNow: readServerNow })
  const [choosing, setChoosing] = useState(false)
  const bubbleOf = (side: 'me' | 'opponent') =>
    bubble?.from === side ? (
      <SpeechBubble key={bubble.id} author={names[side]} side={side} text={messageText(bubble, t)} emote={bubble.emote ?? undefined} onOpen={onOpen} />
    ) : undefined
  if (!chat) return null
  // Interagir reste toujours actif : quand il faut attendre, il dit pourquoi au lieu d'ouvrir les emotes.
  const interact = () => {
    const alert = chatAlert(chat, names.opponent, t)
    if (alert) showDialog({ ...alert, icon: ChatCircleIcon, actions: [{ label: t('chat.alertClose') }] })
    else setChoosing(true)
  }
  return {
    bubbles: { me: bubbleOf('me'), opponent: bubbleOf('opponent') },
    button: <BarButton icon={ChatCircleIcon} label={t('chat.open', { name: names.opponent })} badge={chat.unread > 0 ? 'dot' : undefined} onClick={onOpen} />,
    interact: { loading: sending, onClick: interact },
    sheet: (
      <EmoteSheet
        chat={chat}
        open={choosing}
        onClose={() => setChoosing(false)}
        onSelect={(emote) => send({ emote }, { onError: (error) => toastError(error, t('chat.sendError')) })}
      />
    ),
  }
}
