import { CaretLeftIcon } from '@phosphor-icons/react'
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { setStyleVar, supportsScrollTimeline } from '../lib/style-var'
import { OfficialBadge, PremiumBadge } from '../brand/premium-badge'
import { useBannerPresence, useGlobalBanner } from '../primitives/banner'
import { FLOATING_WITHOUT_NAV } from './floating-slot'
import { IconButton } from '../primitives/icon-button'
import { tokens } from '../tokens.generated'
import { useT } from '@/lib/i18n'

/** Hauteur de la zone image, safe area comprise. */
const HERO_HEIGHT = 320
/** Hauteur de la barre repliée, jeton `size.topBar` (64 px, toutes plateformes). */
const BAR_HEIGHT = tokens.size.topBar
/** Taille du titre replié dans la barre. */
const COLLAPSED_SIZE = 17
/** Fin de la montée pendant laquelle le titre rejoint le bord et rétrécit. */
const COLLAPSE_LENGTH = 160

/** Ramène le scroll au point où le bloc `sticky` se colle, s'il est dépassé. */
const ParallaxScrollContext = createContext<(() => void) | null>(null)

export const useParallaxScrollReset = () => useContext(ParallaxScrollContext)

export type ParallaxScreenProps = {
  heroHeight?: number
  /** Absente : fond uni, pour une bannière facultative. */
  image?: string
  title: string
  /** Joueur Premium (Profil, Fiche joueur) : `PremiumBadge` après le titre, sur l'image et dans la barre compacte. */
  premium?: boolean
  /** Sujet éditorial de Joutio : `OfficialBadge` après le titre (fiche sujet). */
  official?: boolean
  /** Au-dessus du titre, par exemple la catégorie. */
  eyebrow?: ReactNode
  /** Titre centré sur l'image, pour une identité plutôt qu'un sujet. */
  centered?: boolean
  /** `false` sur un onglet, qui n'a pas d'écran précédent. */
  back?: boolean
  onBack?: () => void
  /** Actions de droite, toujours visibles sur l'image comme sur la barre. */
  right?: ReactNode
  /** Sous l'image : défile avec elle. */
  intro?: ReactNode
  /** Reste collé sous la barre compacte, typiquement des onglets. */
  sticky?: ReactNode
  /** Bouton flottant, posé en bas à droite du contenu. */
  floating?: ReactNode
  /** Actions principales, fixes au-dessus de la navigation. */
  bottomBar?: ReactNode
  bottomNav?: ReactNode
  overlay?: ReactNode
  /**
   * `Banner` tout en haut, au-dessus de l'image : elle porte la safe area haute, l'image et la barre compacte
   * commencent sous elle.
   */
  banner?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Écran à en-tête image : l'image glisse en parallaxe et se replie en barre compacte, le bloc `sticky`
 * reste accroché dessous. `right` garde les mêmes boutons sur l'image et sur la barre. Reprend le « Details Header » de sticky-parallax-header.
 */
export function ParallaxScreen({ heroHeight = HERO_HEIGHT, image, title, premium = false, official = false, eyebrow, centered = false, back = true, onBack, right, intro, sticky, floating, bottomBar, bottomNav, overlay, banner: own, className, children }: ParallaxScreenProps) {
  const t = useT()
  const global = useGlobalBanner()
  const banner = useBannerPresence(global ?? own)
  const main = useRef<HTMLElement>(null)
  const stickyBlock = useRef<HTMLDivElement>(null)
  const stickyStart = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const heroImage = useRef<HTMLImageElement>(null)
  const heroTitle = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const slot = useRef<HTMLSpanElement>(null)
  const mover = useRef<HTMLDivElement>(null)
  const name = useRef<HTMLHeadingElement>(null)
  const leading = useRef<HTMLSpanElement>(null)
  const trailing = useRef<HTMLSpanElement>(null)
  const rebound = useRef(false)

  // Le contenu remplit juste l'espace sous le bloc collé, ou sous la barre sans bloc collé : le titre peut toujours
  // monter jusqu'au bout, même sous un contenu court.
  const hasSticky = Boolean(sticky)
  useLayoutEffect(() => {
    const scroller = main.current
    const area = content.current
    if (!scroller || !area) return
    const block = stickyBlock.current
    const update = () => {
      // Sans bloc collé, une demi-barre de marge couvre la course du titre, un peu plus longue que celle de l'image.
      const taken = block ? (Number.parseFloat(getComputedStyle(block).top) || 0) + block.offsetHeight : BAR_HEIGHT / 2
      area.style.minHeight = `${scroller.clientHeight - taken}px`
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(scroller)
    if (block) observer.observe(block)
    return () => observer.disconnect()
  }, [hasSticky])

  // Le titre est un seul élément, posé sur la barre à la place qu'un gabarit lui réserve sur l'image : il monte avec le
  // contenu puis reste dans la barre, à gauche. Mesuré à la mise en page seulement, jamais pendant le défilement.
  const travel = useRef({ rise: 1 })
  useLayoutEffect(() => {
    const block = heroTitle.current
    const place = slot.current
    const box = mover.current
    const heading = name.current
    const top = bar.current
    const root = main.current?.closest<HTMLElement>('.jo-parallax')
    if (!block || !place || !box || !heading || !top || !root) return
    const update = () => {
      const rtl = getComputedStyle(heading).direction === 'rtl'
      const start = back && leading.current ? (rtl ? top.offsetWidth - leading.current.offsetLeft : leading.current.offsetLeft + leading.current.offsetWidth) + 8 : 16
      const actions = trailing.current?.offsetWidth ?? 0
      const end = actions ? actions + 12 + 8 : 16
      const scale = Math.min(1, COLLAPSED_SIZE / (Number.parseFloat(getComputedStyle(heading).fontSize) || COLLAPSED_SIZE))
      // Un titre long est tronqué dès l'image, à ce que la barre saura loger une fois réduit.
      const max = `${Math.min(block.clientWidth, (top.offsetWidth - start - end) / scale)}px`
      place.style.maxWidth = max
      heading.style.maxWidth = max
      const x = block.offsetLeft + place.offsetLeft
      const y = block.offsetTop + place.offsetTop
      Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${place.offsetWidth}px`, height: `${place.offsetHeight}px` })
      const rise = Math.max(1, y + place.offsetHeight / 2 - (top.offsetHeight - BAR_HEIGHT / 2))
      const shift = rtl ? top.offsetWidth - start - (x + place.offsetWidth) : start - x
      travel.current = { rise }
      setStyleVar(root, '--jo-title-rise', `${rise}px`)
      setStyleVar(root, '--jo-title-from', `${Math.max(0, rise - COLLAPSE_LENGTH)}px`)
      setStyleVar(heading, '--jo-title-x', `${shift}px`)
      setStyleVar(heading, '--jo-title-scale', String(scale))
    }
    update()
    const observer = new ResizeObserver(update)
    for (const element of [block, place, trailing.current]) if (element) observer.observe(element)
    return () => observer.disconnect()
  }, [title, back])

  const resetScroll = useCallback(() => {
    const scroller = main.current
    const block = stickyBlock.current
    if (!scroller || !block) return
    const top = Number.parseFloat(getComputedStyle(block).top) || 0
    scroller.scrollTop = Math.min(scroller.scrollTop, block.offsetTop - top)
  }, [])
  const context = useMemo(() => resetScroll, [resetScroll])

  // Jamais d'écriture sur la racine : elle porte tout le contenu qui défile, que Chrome mobile repeindrait à chaque frame
  // (surfaces qui se décalent). La parallaxe passe par `animation-timeline` (index.css) ; restent les filets, presque
  // binaires, écrits sur le bloc collé et la barre. Sans scroll-timeline, le repli écrit sur l'image, le titre et la barre.
  const onScroll = (event: React.UIEvent<HTMLElement>) => {
    const distance = heroHeight - BAR_HEIGHT
    const top = event.currentTarget.scrollTop
    const block = stickyBlock.current
    const barTop = block ? Number.parseFloat(getComputedStyle(block).top) || 0 : 0
    const distanceToDock = Math.max(0, (stickyStart.current?.offsetTop ?? 0) - barTop)
    const dock = block && top >= distanceToDock - 0.5 ? '1' : '0'
    const progress = Math.min(1, Math.max(0, top / distance))
    const edge = progress * 1.3 >= 1 ? '1' : '0'
    for (const element of [block, bar.current]) {
      setStyleVar(element, '--jo-tabs-dock', dock)
      setStyleVar(element, '--jo-header-edge', edge)
    }
    // Au rebond, le titre descend avec l'image. Sans `animation-timeline`, celui de l'image défile avec elle et celui de
    // la barre apparaît une fois l'autre arrivé. Écritures aux seuls changements d'état.
    if ((top < 0 || rebound.current) && mover.current) mover.current.style.translate = top < 0 ? `0 ${-top}px` : ''
    rebound.current = top < 0
    if (!supportsScrollTimeline) mover.current?.toggleAttribute('data-scrolled', top >= travel.current.rise)
    if (supportsScrollTimeline) return
    setStyleVar(heroImage.current, '--jo-parallax-scroll', `${top}px`)
    setStyleVar(bar.current, '--jo-parallax-progress', String(progress))
  }

  const barHeight = `calc(var(--jo-safe-top, 0px) + ${BAR_HEIGHT}px)`
  return (
    <div
      // Largeur « regular » (`jo-regular`) : bottom nav en rail à gauche, comme `Screen`.
      className={cn('jo-parallax relative flex h-full flex-col overflow-hidden bg-jo-bg text-jo-text', bottomNav && 'jo-regular:flex-row-reverse', className)}
      style={{ '--jo-parallax-hero': `${heroHeight}px`, '--jo-parallax-distance': `${heroHeight - BAR_HEIGHT}px` } as React.CSSProperties}
    >
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      {banner}
      {/* Sous une bande, la safe area haute est déjà prise : l'image et la barre compacte repartent de 0. */}
      <div className="relative flex min-h-0 flex-1 flex-col" style={banner ? ({ '--jo-safe-top': '0px' } as React.CSSProperties) : undefined}>
      <div className="relative min-h-0 flex-1">
      {/* Sans `overscroll-contain` (écart web du 2026-11-12) : en haut du défilement, le geste rejoint la page et le
          navigateur mobile peut rafraîchir, comme sur les écrans `Screen` (Fiche sujet, Profil, Fiche joueur). */}
      <main ref={main} onScroll={onScroll} className="jo-parallax-scroller jo-no-scrollbar h-full overflow-y-auto">
        <div className="relative overflow-hidden bg-jo-surface" style={{ height: heroHeight }}>
          {image && <img ref={heroImage} src={image} alt="" className="jo-parallax-image absolute inset-0 size-full object-cover" />}
          <div className="absolute inset-0 bg-linear-to-t from-jo-bg via-jo-bg/40 to-transparent" />
          {/* Identité centrée (Profil, Fiche joueur) : 24 px entre l'avatar, dont le cadre de rang déborde, et le pseudonyme. */}
          <div ref={heroTitle} className={cn('absolute inset-x-4 bottom-3 grid', centered ? 'gap-6 justify-items-center text-center' : 'gap-1')}>
            {eyebrow && <div className="jo-hero-eyebrow jo-type-caption font-semibold">{eyebrow}</div>}
            {/* Gabarit du titre : il en réserve la place, le titre lui-même est sur la barre. */}
            <span ref={slot} aria-hidden className={cn('jo-hero-slot jo-type-title-1 flex min-w-0 items-center gap-1', centered && 'justify-center')}>
              <span className="line-clamp-2 min-w-0 text-balance">{title}</span>
              {premium && <PremiumBadge size={22} />}
              {official && <OfficialBadge size={22} />}
            </span>
          </div>
        </div>
        {intro && <div className="px-4 pt-1 pb-2">{intro}</div>}
        {sticky && (
          <>
            <div ref={stickyStart} aria-hidden />
            <div ref={stickyBlock} className="sticky z-10 bg-jo-bg px-4 pt-2 pb-2" style={{ top: barHeight }}>
              {sticky}
              <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-jo-border" style={{ opacity: 'calc(var(--jo-header-edge, 0) * var(--jo-tabs-dock, 0))' }} />
            </div>
          </>
        )}
        {/* Colonne : la page d'onglet (`TabPanel`) s'étire jusqu'en bas, même sous un contenu court. */}
        <div ref={content} className="flex flex-col">
          <ParallaxScrollContext.Provider value={context}>{children}</ParallaxScrollContext.Provider>
        </div>
      </main>
      {floating && <div className={cn('absolute right-4 z-10', !bottomNav && !bottomBar ? FLOATING_WITHOUT_NAV : 'bottom-4')}>{floating}</div>}
      </div>
      <div ref={bar} className="pointer-events-none absolute inset-x-0 top-0 z-10" style={{ height: barHeight }}>
        {/* La barre d'état reste lisible sur n'importe quelle image : voile épinglé à l'écran, qui ne suit ni le tiré ni
            l'image, et s'efface quand la barre devient opaque. */}
        <div aria-hidden className="jo-parallax-scrim absolute inset-x-0 top-0 h-28 bg-linear-to-b from-jo-bg/80 to-transparent" />
        <div className="jo-parallax-bar absolute inset-0 bg-jo-bg" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-jo-border" style={{ opacity: 'calc(var(--jo-header-edge, 0) * (1 - var(--jo-tabs-dock, 0)))' }} />
        <div className="jo-parallax-buttons absolute inset-x-0 bottom-0 flex h-[var(--jo-size-top-bar)] items-center justify-between gap-2 px-3">
          <span ref={leading} className="pointer-events-auto flex">{back && <IconButton icon={CaretLeftIcon} label={t('topic.back')} media onClick={onBack} />}</span>
          <span ref={trailing} className="pointer-events-auto flex gap-2">{right}</span>
        </div>
        <div ref={mover} className="jo-hero-name">
          <h1 ref={name} className={cn('jo-type-title-1 flex items-center gap-1', centered && 'justify-center')}>
            <span className="line-clamp-2 min-w-0 text-balance">{title}</span>
            {premium && <PremiumBadge size={22} />}
            {official && <OfficialBadge size={22} />}
          </h1>
        </div>
      </div>
      </div>
      {bottomBar && <div className={cn('jo-bottom-bar flex-none border-t border-jo-border px-4 pt-2', bottomNav ? 'pb-2' : 'pb-[calc(var(--jo-safe-bottom,0px)+8px)]')}>{bottomBar}</div>}
      </div>
      {bottomNav}
      {overlay}
    </div>
  )
}
