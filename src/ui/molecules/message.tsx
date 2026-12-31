import { Emote, type EmoteProps } from '../atoms/emote'
import { cn } from '../lib/cn'

export type MessageProps = {
  /** Ce qui est dit : une réponse rapide, ou le nom de l'emote. */
  text: string
  /** Montrée sans fond, à la place du texte. */
  emote?: EmoteProps['code']
  from: 'me' | 'opp'
  meta?: string
  /** Pseudonyme de l'auteur, lu avant le texte : à l'écran, seul le côté le dit. */
  author: string
}

/** Un message du chat de partie : les miens à droite, en accent. */
export function Message({ text, emote, from, meta, author }: MessageProps) {
  const mine = from === 'me'
  return (
    <div className={cn('grid w-full gap-1', mine ? 'justify-items-end' : 'justify-items-start')}>
      <p
        className={cn(
          'jo-type-body m-0 max-w-[78%] rounded-jo-lg px-3 py-2 text-pretty',
          emote ? 'px-1 py-0' : mine ? 'rounded-br-jo-xs bg-jo-accent text-jo-on-accent' : 'rounded-bl-jo-xs bg-jo-raised text-jo-text',
        )}
      >
        <span className="sr-only">{author} : </span>
        {emote ? (
          <>
            <Emote code={emote} size={48} />
            <span className="sr-only">{text}</span>
          </>
        ) : (
          text
        )}
      </p>
      {meta && <span className="jo-type-caption text-jo-muted">{meta}</span>}
    </div>
  )
}
