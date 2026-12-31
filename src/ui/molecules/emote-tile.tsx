import { Emote, type EmoteProps } from '../atoms/emote'

export type EmoteTileProps = {
  code: EmoteProps['code']
  label: string
  onSelect: () => void
}

/** Une emote à envoyer : la toucher l'envoie, sans confirmation. */
export function EmoteTile({ code, label, onSelect }: EmoteTileProps) {
  return (
    <button type="button" onClick={onSelect} className="jo-transition jo-focus grid min-w-0 cursor-pointer justify-items-center gap-1 rounded-jo-md bg-jo-raised px-2 py-3 jo-pressed:scale-[.98]">
      <Emote code={code} />
      <span className="jo-type-caption w-full truncate text-center font-semibold text-jo-text">{label}</span>
    </button>
  )
}
