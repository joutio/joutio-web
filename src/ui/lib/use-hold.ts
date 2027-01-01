import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { PULL_HAPTIC_REST, pullHapticStep } from './pull-haptic-step'
import { vibrate } from './vibrate'

/** Durée d'un appui long : assez pour sentir la vibration monter, et pour lâcher si on ne le voulait pas. */
export const HOLD_MS = 900

/** Le temps d'un appui court, où rien ne se montre ni ne vibre. */
export const HOLD_DELAY_MS = 200

/** Lâché entre cette durée et `HOLD_MS`, l'appui est abandonné : ni court, ni long. */
const PRESS_MAX_MS = 250

/** Au-delà, le doigt fait défiler : ce n'est plus un appui. */
const SLOP = 10

export type HoldHandlers = {
  /** L'appui long est allé au bout. */
  onHold?: () => void
  /** De 0 à 1 pendant l'appui long, image par image ; `undefined` quand le doigt se lève, avant la fin ou après. */
  onHoldProgress?: (progress: number | undefined) => void
}

/** Déroule un appui long : la progression, et la vibration qui monte par les crans du tiré pour rafraîchir. Rend de quoi l'arrêter. */
export function trackHold({ onHold, onHoldProgress }: HoldHandlers) {
  const since = performance.now()
  let haptic = PULL_HAPTIC_REST
  let frame = 0
  const follow = () => {
    const progress = Math.min(1, Math.max(0, (performance.now() - since - HOLD_DELAY_MS) / (HOLD_MS - HOLD_DELAY_MS)))
    const next = pullHapticStep(haptic, progress)
    haptic = next.state
    if (next.tick) vibrate(next.tick)
    if (progress > 0) onHoldProgress?.(progress)
    if (progress < 1) frame = requestAnimationFrame(follow)
    else onHold?.()
  }
  frame = requestAnimationFrame(follow)
  return () => cancelAnimationFrame(frame)
}

/**
 * Appui court ou long sur un même bouton. L'appui long part au bout de `HOLD_MS`, doigt encore posé, et le relâcher qui suit ne
 * compte pas pour un appui court. `holding` : l'appui est en cours, pour le montrer. Sans `onHold`, un bouton ordinaire.
 */
export function useHold({ onPress, onHold, onHoldProgress }: HoldHandlers & { onPress?: () => void }) {
  const [holding, setHolding] = useState(false)
  /** Arrête l'appui en cours ; absent quand il n'y en a pas. */
  const cancel = useRef<() => void>(undefined)
  const start = useRef({ x: 0, y: 0, at: 0 })
  /** L'appui long est allé au bout, le doigt est encore posé. */
  const held = useRef(false)
  /** Le relâcher ne vaut pas un appui court : l'appui long est parti, ou abandonné. */
  const consumed = useRef(false)
  useEffect(() => () => cancel.current?.(), [])

  const end = () => {
    cancel.current = undefined
    setHolding(false)
  }
  const abandon = () => {
    if (!cancel.current) return
    cancel.current()
    if (performance.now() - start.current.at > PRESS_MAX_MS) consumed.current = true
    end()
    onHoldProgress?.(undefined)
  }
  const release = () => {
    abandon()
    if (held.current) onHoldProgress?.(undefined)
    held.current = false
  }
  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      consumed.current = false
      held.current = false
      if (!onHold || !event.isPrimary || event.button !== 0) return
      start.current = { x: event.clientX, y: event.clientY, at: performance.now() }
      // Le doigt peut glisser hors du bouton sans que l'appui s'arrête.
      event.currentTarget.setPointerCapture(event.pointerId)
      setHolding(true)
      cancel.current = trackHold({
        onHoldProgress,
        onHold: () => {
          consumed.current = true
          held.current = true
          end()
          onHold()
        },
      })
    },
    onPointerMove: (event: PointerEvent) => {
      if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > SLOP) abandon()
    },
    onPointerUp: release,
    onPointerCancel: release,
    // Le menu du navigateur s'ouvre aussi sur un appui long.
    onContextMenu: (event: MouseEvent) => onHold && event.preventDefault(),
    onClick: () => {
      if (!consumed.current) onPress?.()
      consumed.current = false
    },
  }
  return { holding, handlers }
}
