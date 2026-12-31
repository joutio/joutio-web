import { chatMessagesOf, chatNotice, messageText, quickReplyText, useReadChat, useSendMessage, type Chat, type ChatPlace, type MessageContent } from '@joutio/client/chat'
import { ChatCircleIcon, SmileyIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { useLanguageStore, useT } from '@/lib/i18n'
import { toastError } from '@/shared/error'
import { BottomActions, Button, Chip, EmptyState, Message, Pill, Screen } from '@/ui'
import { EmoteSheet } from './emote-sheet'

export type ChatScreenProps = {
  place: ChatPlace
  chat: Chat
  playerId: string
  names: { me: string; opponent: string }
  /** Rappel de la partie, en tête du fil. */
  recap: string
  /** Écran précédent : « Salon » ou « Résultat ». */
  back: string
  onBack: () => void
}

/**
 * Chat de partie (`chat.md` § 3) : emotes et réponses rapides, sans saisie libre. Posé au-dessus de l'écran qui l'a ouvert, qui
 * reste monté : le joueur y est toujours présent.
 */
export function ChatScreen({ place, chat, playerId, names, recap, back, onBack }: ChatScreenProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { send, sending } = useSendMessage(place)
  useReadChat(place, chat)
  const [choosing, setChoosing] = useState(false)
  const messages = chatMessagesOf(chat, playerId, language)
  const notice = chatNotice(chat, names.opponent, t)
  const say = (content: MessageContent) => send(content, { onError: (error) => toastError(error, t('chat.sendError')) })

  // Le dernier message reste visible, à l'ouverture comme à l'arrivée d'un autre.
  const end = useRef<HTMLDivElement>(null)
  const last = messages.at(-1)?.id
  useEffect(() => {
    if (last) end.current?.scrollIntoView({ block: 'end' })
  }, [last])

  return (
    <div className="absolute inset-0 z-30">
      <Screen
        back={back}
        title={names.opponent}
        onBack={onBack}
        overlay={<EmoteSheet chat={chat} open={choosing} onClose={() => setChoosing(false)} onSelect={(emote) => say({ emote })} />}
        bottomBar={
          <BottomActions>
            {notice ? (
              <p className="jo-type-callout m-0 py-2 text-center text-pretty text-jo-muted" role="status">
                {notice}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap justify-center gap-x-2 gap-y-3 py-1">
                  {chat.quickReplies.map((quickReply) => (
                    <Chip key={quickReply} variant="suggestion" disabled={sending} onClick={() => say({ quickReply })}>
                      {quickReplyText(quickReply, t)}
                    </Chip>
                  ))}
                </div>
                <Button size="L" variant="gray" tone="neutral" full icon={SmileyIcon} disabled={sending} onClick={() => setChoosing(true)}>
                  {t('chat.sendEmote')}
                </Button>
              </>
            )}
          </BottomActions>
        }
      >
        <div className="grid content-start gap-2 px-4 py-2">
          <div className="justify-self-center">
            <Pill>{recap}</Pill>
          </div>
          {messages.length === 0 && <EmptyState icon={ChatCircleIcon} title={t('chat.emptyTitle')} description={t('chat.emptyText', { name: names.opponent })} />}
          {messages.map((message) => (
            <Message key={message.id} from={message.from === 'me' ? 'me' : 'opp'} author={names[message.from]} text={messageText(message, t)} emote={message.emote ?? undefined} meta={message.time ?? undefined} />
          ))}
          <div ref={end} />
        </div>
      </Screen>
    </div>
  )
}
