import {
  CrownIcon,
  FireIcon,
  HandFistIcon,
  HandWavingIcon,
  HandsClappingIcon,
  HandshakeIcon,
  HeartIcon,
  RocketIcon,
  SkullIcon,
  SmileyIcon,
  SmileyWinkIcon,
  SmileyXEyesIcon,
  StarIcon,
  SunglassesIcon,
  type Icon,
} from '@phosphor-icons/react'
import { cn } from '../lib/cn'

/** Les pictogrammes pleins du design system, un seul ton chacun, sous leur code du serveur. */
const EMOTES = {
  CLAP_EMOTE: { icon: HandsClappingIcon, className: 'text-jo-accent-ink' },
  FIRE_EMOTE: { icon: FireIcon, className: 'text-jo-wrong' },
  LAUGH_EMOTE: { icon: SmileyIcon, className: 'text-jo-accent-ink' },
  OUCH_EMOTE: { icon: SmileyXEyesIcon, className: 'text-jo-wrong' },
  GG_EMOTE: { icon: HandshakeIcon, className: 'text-jo-correct' },
  WAVE_EMOTE: { icon: HandWavingIcon, className: 'text-jo-correct' },
  READY_EMOTE: { icon: HandFistIcon, className: 'text-jo-accent-ink' },
  COOL_EMOTE: { icon: SunglassesIcon, className: 'text-jo-accent-ink' },
  HEART_EMOTE: { icon: HeartIcon, className: 'text-jo-wrong' },
  WINK_EMOTE: { icon: SmileyWinkIcon, className: 'text-jo-correct' },
  STAR_EMOTE: { icon: StarIcon, className: 'text-jo-accent-ink' },
  ROCKET_EMOTE: { icon: RocketIcon, className: 'text-jo-accent-ink' },
  SKULL_EMOTE: { icon: SkullIcon, className: 'text-jo-wrong' },
  CROWN_EMOTE: { icon: CrownIcon, className: 'text-jo-accent-ink' },
} as const satisfies Record<string, { icon: Icon; className: string }>

export type EmoteProps = {
  code: keyof typeof EMOTES
  size?: number
  className?: string
}

/** Une emote, seule. Le libellé voisin la nomme : masquée aux lecteurs d'écran. */
export function Emote({ code, size = 40, className }: EmoteProps) {
  const { icon: IconComponent, className: tone } = EMOTES[code]
  return (
    <span aria-hidden className={cn('inline-flex flex-none', tone, className)}>
      <IconComponent size={size} weight="fill" />
    </span>
  )
}
