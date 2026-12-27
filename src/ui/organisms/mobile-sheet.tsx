import { CaretLeftIcon, XIcon } from '@phosphor-icons/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Drawer } from 'vaul'
import { cn } from '../lib/cn'
import { KeptWhileClosed } from '../lib/kept-while-closed'
import { IconButton } from '../atoms/icon-button'
import { pullAfterScroll } from '../lib/pull-after-scroll'
import { layerInUse, SheetLayer } from '../lib/sheet-layer'
import { useT } from '@/lib/i18n'

export type MobileSheetProps = {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  /** Retour, pour une feuille à plusieurs étapes. */
  onBack?: () => void
  /** Remplace le bouton Fermer. */
  action?: ReactNode
  /** Hauteur fixe de grande feuille : le contenu remplit l'espace. */
  tall?: boolean
  /** Actions, toujours visibles sous le contenu qui défile. */
  footer?: ReactNode
  children: ReactNode
}

/**
 * Sheet rendue dans l'écran (absolute, sans portail : elle reste dans la colonne de `WebFrame`). Sur le web, le geste,
 * le voile, le focus et Échap viennent de Vaul (décision du 2026-11-12) : on la tire vers le bas pour la fermer, un
 * contenu qui défile ne la ferme qu'une fois revenu en haut, dans le même geste (`pullAfterScroll`). Une zone balayable horizontalement (carrousel) porte
 * `data-vaul-no-drag`. Un dialogue ouvert depuis la feuille se rend dans son calque (`SheetLayer`) : il reçoit clics et
 * focus, et Échap ou un toucher dans le dialogue ne ferment pas la feuille.
 */
export function MobileSheet({ open, onClose, title, subtitle, onBack, action, tall = false, footer, children }: MobileSheetProps) {
  const t = useT()
  const layer = useRef<HTMLElement | null>(null)
  const onLayer = useCallback((node: HTMLElement | null) => {
    layer.current = node
  }, [])
  const close = useRef(onClose)
  useLayoutEffect(() => {
    close.current = onClose
  })
  const onScroller = useCallback((node: HTMLDivElement | null) => {
    if (node) return pullAfterScroll(node, () => close.current())
  }, [])
  return (
    <Drawer.Root open={open} onOpenChange={(next) => !next && onClose()} noBodyStyles repositionInputs={false}>
      <Drawer.Overlay className="absolute inset-0 z-20 bg-jo-scrim" />
      <Drawer.Content
        aria-describedby={undefined}
        onEscapeKeyDown={(event) => layerInUse(layer.current) && event.preventDefault()}
        onInteractOutside={(event) => layerInUse(layer.current) && event.preventDefault()}
        className={cn(
          'absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-jo-xl bg-jo-surface pb-[var(--jo-safe-bottom,0px)] outline-none',
          tall ? 'h-[92%]' : 'max-h-[80%]',
        )}
      >
        <KeptWhileClosed open={open}>
        <Drawer.Title className="sr-only">{title}</Drawer.Title>
        <div className="grid w-full gap-1 px-2 pt-2 pb-1">
          <span className="h-[5px] w-9 justify-self-center rounded-jo-xs bg-jo-border" />
          <div className="grid grid-cols-[minmax(44px,1fr)_auto_minmax(44px,1fr)] items-center gap-2">
            <span className="flex justify-self-start">
              {onBack && <IconButton icon={CaretLeftIcon} label={t('topic.back')} variant="gray" onClick={onBack} />}
            </span>
            <div className="grid min-w-0 text-center">
              <h2 className="jo-type-headline truncate">{title}</h2>
              {subtitle && <span className="jo-type-caption text-jo-muted">{subtitle}</span>}
            </div>
            <span className="flex justify-self-end">
              {action ?? (onClose && <IconButton icon={XIcon} label={t('play.close')} variant="gray" onClick={onClose} />)}
            </span>
          </div>
        </div>
        <div ref={onScroller} className={cn('jo-no-scrollbar min-h-0 flex-auto overflow-y-auto px-4', footer ? 'pb-2' : 'pb-4')}>{children}</div>
        {footer && <div className="flex-none px-4 pt-2 pb-4">{footer}</div>}
        </KeptWhileClosed>
        <SheetLayer onLayer={onLayer} />
      </Drawer.Content>
    </Drawer.Root>
  )
}

/**
 * Contenu qui coûte (requête, longue liste, images) : `fallback` (des `Skeleton`) tient sa place tant que la feuille
 * glisse. La fin est celle des animations de la feuille (`getAnimations`), sans minuteur ; en mouvement réduit, il n'y
 * en a pas et le contenu se monte aussitôt.
 */
export function SheetDeferred({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const probe = useRef<HTMLSpanElement>(null)
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    let mounted = true
    const animations = probe.current?.closest('[data-vaul-drawer]')?.getAnimations?.() ?? []
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => mounted && setSettled(true))
    return () => {
      mounted = false
    }
  }, [])
  if (settled) return children
  return (
    <>
      <span ref={probe} hidden />
      {fallback}
    </>
  )
}
