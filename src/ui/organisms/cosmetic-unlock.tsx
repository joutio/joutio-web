import type { Icon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Button } from '../atoms/button'
import { cosmeticColor, cosmeticInk } from '../lib/tokens'
import type { CosmeticKind } from '../tokens.generated'
import { UnlockContent } from './unlock-content'

export type CosmeticUnlockProps = {
  /** Sa sorte : la couleur du halo. */
  kind: CosmeticKind
  /** Par exemple `Nouveau trait d'avatar`. */
  announcement: string
  /** L'article en grand : un avatar ou une emote. */
  visual: ReactNode
  title: string
  text: string
  /** `Essayer`, ou `Voir dans le Coffre`. */
  action?: { label: string; icon?: Icon; onClick?: () => void }
}

/** Un cosmétique gagné, dans `UnlockSequence`, après le badge qui le donne. Le halo dit sa sorte, jamais un rang. */
export function CosmeticUnlock({ kind, announcement, visual, title, text, action }: CosmeticUnlockProps) {
  return (
    <UnlockContent
      accent={{ glow: cosmeticColor(kind), ink: cosmeticInk(kind) }}
      hero={visual}
      heroMotion="jo-celebrate"
      eyebrow={announcement}
      headline={title}
      text={text}
      extra={
        action && (
          <Button variant="gray" tone="neutral" size="S" icon={action.icon} onClick={action.onClick}>
            {action.label}
          </Button>
        )
      }
    />
  )
}
