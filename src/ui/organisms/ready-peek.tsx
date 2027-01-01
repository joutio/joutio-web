import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { useT } from '@/lib/i18n'

/** La carte reste tant que le doigt est posé ; levé dès le dernier cran, le temps de lire « Tu es partant ». */
const OPEN_MIN_MS = 700

/** `follow` : sous le doigt. `open` : l'appui est allé au bout. */
type PeekState = 'closed' | 'follow' | 'open'

/** L'appui long de l'éclair : ce que la barre doit appeler (`hold`) et ce que la carte doit montrer (`peek`). */
export function useReadyPeek({ ready, onToggle }: { ready: boolean; onToggle: (ready: boolean) => void }) {
  const [state, setState] = useState<PeekState>('closed')
  /** Ce que l'appui fait : partant, ou ne plus l'être. */
  const [starting, setStarting] = useState(true)
  const ref = useRef<HTMLDivElement>(null)
  const openedAt = useRef(-OPEN_MIN_MS)
  const closing = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(closing.current), [])

  /** La carte suit l'appui sans rendu : vite lisible, puis plus lente à l'approche du dernier cran. */
  const onHoldProgress = useCallback(
    (progress: number | undefined) => {
      window.clearTimeout(closing.current)
      if (progress === undefined) {
        closing.current = window.setTimeout(() => setState('closed'), Math.max(0, openedAt.current + OPEN_MIN_MS - performance.now()))
        return
      }
      setStarting(!ready)
      setState('follow')
      ref.current?.style.setProperty('--jo-peek', String(1 - (1 - progress) ** 2))
    },
    [ready],
  )
  const onHold = useCallback(() => {
    setState('open')
    openedAt.current = performance.now()
    onToggle(!ready)
  }, [onToggle, ready])
  return { hold: { onHold, onHoldProgress }, peek: { ref, state, starting } }
}

export type ReadyPeekProps = {
  ref?: Ref<HTMLDivElement>
  state: PeekState
  starting: boolean
  ready: boolean
  /** Ma carte ; estompée tant que je ne suis pas partant. */
  children: ReactNode
}

/** Ma carte, qui sort de l'éclair avec l'appui long, et ce que l'appui fait. Sous la barre : l'éclair reste devant. */
export function ReadyPeek({ ref, state, starting, ready, children }: ReadyPeekProps) {
  const t = useT()
  const done = state === 'open' && ready === starting
  const text = done ? (ready ? 'quickMatch.youAreReady' : 'quickMatch.youAreNotReady') : starting ? 'quickMatch.holdToStart' : 'quickMatch.holdToStop'
  return (
    <div
      ref={ref}
      data-state={state}
      className="jo-peek pointer-events-none absolute inset-0 z-[12] flex flex-col justify-end bg-jo-bg/85 px-8 pb-[calc(var(--jo-safe-bottom,0px)+128px)] jo-regular:justify-center jo-regular:pb-0 jo-regular:pl-[120px]"
    >
      <div className="jo-peek-card grid w-full max-w-[360px] justify-items-center gap-4 self-center jo-regular:self-start">
        {/* Estompée mais opaque : la page ne se lit pas au travers. */}
        <div className="h-[400px] w-full rounded-jo-xl bg-jo-bg">
          <div data-ready={ready} className="jo-transition h-full data-[ready=false]:opacity-50">
            {children}
          </div>
        </div>
        <strong role="status" className="jo-type-headline">
          {state === 'closed' ? '' : t(text)}
        </strong>
      </div>
    </div>
  )
}
