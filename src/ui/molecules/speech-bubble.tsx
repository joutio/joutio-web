import { useT } from '@/lib/i18n'
import { Emote, type EmoteProps } from '../atoms/emote'
import { cn } from '../lib/cn'

export type SpeechBubbleProps = {
  /** Pseudonyme de l'auteur, lu avant le message. */
  author: string
  /** Côté de l'avatar : la pointe descend vers lui. */
  side: 'me' | 'opponent'
  /** Ce qui est dit : une réponse rapide, sur deux lignes au plus, ou le nom de l'emote. */
  text: string
  /** Montrée à la place du texte. */
  emote?: EmoteProps['code']
  /** Ouvre la discussion. */
  onOpen: () => void
}

/** Bulle de bande dessinée posée au-dessus d'un avatar : la dernière parole du chat de partie. */
export function SpeechBubble({ author, side, text, emote, onOpen }: SpeechBubbleProps) {
  const t = useT()
  const mine = side === 'me'
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t('chat.bubbleA11y', { name: author, message: text })}
      className={cn(
        'jo-bubble jo-focus relative w-max max-w-28 cursor-pointer rounded-jo-lg border-2 border-jo-text bg-jo-surface text-jo-text',
        emote ? 'px-3 py-1' : 'px-2.5 py-1.5',
        mine ? 'origin-bottom-left' : 'origin-bottom-right',
      )}
    >
      {emote ? <Emote code={emote} size={32} className="flex" /> : <span className="jo-type-caption line-clamp-2 text-center font-semibold text-pretty">{text}</span>}
      <span aria-hidden className={cn('absolute -bottom-[7px] size-3 rotate-45 border-r-2 border-b-2 border-jo-text bg-jo-surface', mine ? 'left-5' : 'right-5')} />
    </button>
  )
}
