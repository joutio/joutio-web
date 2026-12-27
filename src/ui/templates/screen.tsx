import { CaretLeftIcon } from '@phosphor-icons/react'
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { useScrollEdge } from '../lib/scroll-edge'
import { setStyleVar } from '../lib/style-var'
import { ProgressiveBlur } from '../atoms/progressive-blur'
import { useBannerPresence, useGlobalBanner } from '../molecules/banner'
import { IconButton } from '../atoms/icon-button'
import { useT } from '@/lib/i18n'
import { FLOATING_WITHOUT_NAV, FloatingSlot } from '../atoms/floating-slot'
import { MorphingHeader } from '../organisms/morphing-header'
import { BottomBar, ScreenFrame } from './screen-frame'

export type ScreenProps = {
  /** Grand titre qui se replie dans la barre (`navigation.md` § MorphingHeader). */
  title?: string
  /** Contexte de la page sous le titre ; il le suit dans la barre. */
  subtitle?: string
  /** Après le titre, réduit avec lui (badge Premium). */
  badge?: ReactNode
  /** Nom de la page précédente : pose le chevron de retour. Sans `title`, la barre ne porte que lui. */
  back?: string
  onBack?: () => void
  /** Boutons à droite de la barre. */
  actions?: ReactNode
  /** Logo dans la barre au repos : il s'efface quand le titre y arrive (Accueil). */
  brand?: ReactNode
  /** Rien ne défile d'un bloc (pages pleine hauteur) : le titre reste dans la barre. */
  compact?: boolean
  /** Barre sur mesure d'un parcours plein écran (rejoindre) : remplace la barre et le titre. */
  header?: ReactNode
  /** En tête du contenu : défile et disparaît au-dessus de `sticky`. */
  intro?: ReactNode
  /** Reste collé sous la barre : onglets, recherche. Sur mobile, `stickyHeaderIndices`. */
  sticky?: ReactNode
  /**
   * `Banner` (connexion, partie en cours, ouvrir dans l'app) : tout en haut, au-dessus de la barre qu'elle pousse vers le
   * bas. Elle remonte sous la barre d'état et porte elle-même la safe area haute.
   */
  banner?: ReactNode
  /** Barre fixe au-dessus de la bottom nav : action, ligne du joueur, etc. */
  bottomBar?: ReactNode
  bottomNav?: ReactNode
  /** `FloatingButton` : en bas à droite, au-dessus de la barre basse ou à la hauteur de la bottom nav, même absente. */
  floating?: ReactNode
  /** Sheets et overlays, rendus dans l'écran. */
  overlay?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Structure d'un écran mobile : barre du haut, contenu scrollable, barre basse facultative, bottom nav. Le contenu défile
 * **sous** la barre du haut et le bloc collé, derrière un `ProgressiveBlur`.
 * Les safe areas viennent de `--jo-safe-top` et `--jo-safe-bottom`, à 0 par défaut.
 */
export function Screen({ title, subtitle, badge, back, onBack, actions, brand, compact = false, header, intro, sticky, banner: own, bottomBar, bottomNav, floating, overlay, className, children }: ScreenProps) {
  const t = useT()
  const global = useGlobalBanner()
  const banner = useBannerPresence(global ?? own)
  const main = useRef<HTMLElement | null>(null)
  const [scroller, setScroller] = useState<HTMLElement | null>(null)
  const attach = useCallback((element: HTMLElement | null) => {
    main.current = element
    setScroller(element)
  }, [])
  const body = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const blur = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLDivElement>(null)
  const block = useRef<HTMLDivElement>(null)
  // La barre est posée sur le contenu, qui lui réserve sa hauteur.
  useLayoutEffect(() => {
    const bar = head.current
    if (!bar) return
    const update = () => setStyleVar(body.current, '--jo-head', `${bar.offsetHeight}px`)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])
  useScrollEdge({
    scroller: main,
    blur,
    marker,
    block,
    bar: () => head.current?.offsetHeight ?? 0,
    // Sous un grand titre, rien ne touche la barre avant qu'il y soit monté.
    under: (top) => top - Number(main.current?.dataset.joMorph ?? 0),
  })

  const bar =
    header ??
    (title !== undefined ? (
      <MorphingHeader scroller={scroller} title={title} subtitle={subtitle} badge={badge} back={back} onBack={onBack} actions={actions} brand={brand} compact={compact} />
    ) : back !== undefined ? (
      <header className="flex h-[var(--jo-size-top-bar)] items-center px-2">
        <IconButton icon={CaretLeftIcon} label={t('ds.backTo', { back })} className="rtl:[&>svg]:rotate-180" onClick={onBack} />
      </header>
    ) : null)

  return (
    <ScreenFrame bottomNav={bottomNav} overlay={overlay} className={className}>
      {banner && <div className="pointer-events-auto relative z-30 flex-none">{banner}</div>}
      <div ref={body} className={cn('relative flex min-h-0 flex-1 flex-col', banner && 'jo-under-banner')}>
        <div ref={head} className="absolute inset-x-0 top-0 z-[11] pt-[var(--jo-safe-top,0px)]">
          {bar}
        </div>
        {(bar || sticky) && <ProgressiveBlur ref={blur} className="z-[5]" />}
        <main ref={attach} className={cn('jo-no-scrollbar min-h-0 flex-1 scroll-pt-[var(--jo-head,0px)] overflow-y-auto pt-[var(--jo-head,0px)]', !bottomNav && !bottomBar && 'pb-[var(--jo-safe-bottom,0px)]', floating && (!bottomNav && !bottomBar ? 'pb-[calc(var(--jo-safe-bottom,0px)+161px)] jo-regular:pb-[calc(var(--jo-safe-bottom,0px)+80px)]' : 'pb-20'))}>
          {intro === undefined && sticky === undefined ? (
            children
          ) : (
            <div className={cn('flex flex-col', compact ? 'h-full' : 'min-h-full')}>
              {intro}
              {sticky && (
                <>
                  <div ref={marker} />
                  <div ref={block} className="sticky top-0 z-10 flex-none">
                    {sticky}
                  </div>
                </>
              )}
              <div className="flex min-h-0 flex-1 flex-col">{children}</div>
            </div>
          )}
        </main>
      </div>
      <div className="relative z-10 h-0 flex-none">
        <FloatingSlot className={cn('right-4', !bottomNav && !bottomBar ? FLOATING_WITHOUT_NAV : 'bottom-4')}>{floating}</FloatingSlot>
      </div>
      {bottomBar && <BottomBar safeArea={!bottomNav}>{bottomBar}</BottomBar>}
    </ScreenFrame>
  )
}
