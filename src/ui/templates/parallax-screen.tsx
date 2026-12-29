import { CaretLeftIcon } from '@phosphor-icons/react'
import { useCallback, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { ParallaxScrollContext } from '../lib/parallax-scroll'
import { setStyleVar, supportsScrollTimeline } from '../lib/style-var'
import { OfficialBadge, PremiumBadge } from '../atoms/premium-badge'
import { useBannerPresence, useGlobalBanner } from '../molecules/banner'
import { FLOATING_WITHOUT_NAV, FloatingSlot } from '../atoms/floating-slot'
import { IconButton } from '../atoms/icon-button'
import { tokens } from '../tokens.generated'
import { useT } from '@/lib/i18n'
import { BottomBar, ScreenFrame } from './screen-frame'

/** Hauteur de la zone image, safe area comprise. */
const HERO_HEIGHT = 320
/** Hauteur de la barre repliée, jeton `size.topBar` (64 px, toutes plateformes). */
const BAR_HEIGHT = tokens.size.topBar
/** Sans contenu, hauteur sous laquelle l'image ne cède plus : la barre, un grand avatar et le titre. */
const HERO_MIN_HEIGHT = 300
/** Taille du titre replié dans la barre. */
const COLLAPSED_SIZE = 17
/** Fin de la montée pendant laquelle le titre rejoint le bord et rétrécit. */
const COLLAPSE_LENGTH = 160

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
  /** Nom de la page précédente : pose le retour. Absent sur un onglet. */
  back?: string
  onBack?: () => void
  /** Actions de droite, toujours visibles sur l'image comme sur la barre. */
  actions?: ReactNode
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
  /**
   * Absent : l'image et l'`intro` font tout l'écran. L'image cède alors la hauteur qui manque (cadre desktop, peu haut), et
   * l'écran ne défile que si elle est à son minimum.
   */
  children?: ReactNode
}

/**
 * Écran à en-tête image : l'image glisse en parallaxe et se replie en barre compacte, le bloc `sticky`
 * reste accroché dessous. `actions` garde les mêmes boutons sur l'image et sur la barre. Reprend le « Details Header » de sticky-parallax-header.
 */
export function ParallaxScreen({ heroHeight = HERO_HEIGHT, image, title, premium = false, official = false, eyebrow, centered = false, back, onBack, actions, intro, sticky, floating, bottomBar, bottomNav, overlay, banner: own, className, children }: ParallaxScreenProps) {
  const t = useT()
  const global = useGlobalBanner()
  const banner = useBannerPresence(global ?? own)
  const main = useRef<HTMLElement>(null)
  const stickyBlock = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const heroImage = useRef<HTMLImageElement>(null)
  const introBlock = useRef<HTMLDivElement>(null)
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
  const hasContent = children !== undefined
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
  }, [hasSticky, hasContent])

  // Le titre est un seul élément, posé sur la barre à la place qu'un gabarit lui réserve sur l'image : il monte avec le
  // contenu puis reste dans la barre, à gauche. Mesuré à la mise en page seulement, jamais pendant le défilement.
  const travel = useRef({ rise: 1, from: 0 })
  // Sans `animation-timeline` : le titre suit le défilement avec la course et la sortie quadratique de la feuille de style.
  const followTitle = useCallback((top: number) => {
    if (supportsScrollTimeline) return
    const { rise, from } = travel.current
    const progress = Math.min(1, Math.max(0, (top - from) / Math.max(1, rise - from)))
    setStyleVar(mover.current, '--jo-title-shift', `${Math.min(rise, Math.max(0, top))}px`)
    setStyleVar(mover.current, '--jo-title-progress', String(1 - (1 - progress) ** 2))
  }, [])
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
      const taken = trailing.current?.offsetWidth ?? 0
      const end = taken ? taken + 12 + 8 : 16
      const scale = Math.min(1, COLLAPSED_SIZE / (Number.parseFloat(getComputedStyle(heading).fontSize) || COLLAPSED_SIZE))
      // Une seule ligne, badge après l'ellipse et toujours entier. Tronqué seulement à la limite de son conteneur : sur
      // l'image la largeur du bloc, dans la barre toute la place entre le retour et les actions.
      const room = (top.offsetWidth - start - end) / scale
      const large = block.clientWidth
      place.style.maxWidth = `${large}px`
      setStyleVar(heading, '--jo-title-large', `${large}px`)
      setStyleVar(heading, '--jo-title-docked', `${room}px`)
      const x = block.offsetLeft + place.offsetLeft
      const y = block.offsetTop + place.offsetTop
      // Largeur au pixel supérieur : `offsetWidth` arrondit au plus proche, et une fraction perdue suffit à tronquer le nom.
      Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${Math.ceil(Number.parseFloat(getComputedStyle(place).width))}px`, height: `${place.offsetHeight}px` })
      const rise = Math.max(1, y + place.offsetHeight / 2 - (top.offsetHeight - BAR_HEIGHT / 2))
      const shift = rtl ? top.offsetWidth - start - (x + place.offsetWidth) : start - x
      const from = Math.max(0, rise - COLLAPSE_LENGTH)
      travel.current = { rise, from }
      box.toggleAttribute('data-docked', (main.current?.scrollTop ?? 0) >= rise)
      setStyleVar(root, '--jo-title-rise', `${rise}px`)
      setStyleVar(root, '--jo-title-from', `${from}px`)
      setStyleVar(heading, '--jo-title-x', `${shift}px`)
      setStyleVar(heading, '--jo-title-scale', String(scale))
      followTitle(main.current?.scrollTop ?? 0)
    }
    update()
    const observer = new ResizeObserver(update)
    // La barre aussi : une bannière qui arrive ou repart lui retire ou lui rend la safe area haute.
    // L'écran et l'`intro` : sans contenu, ce sont eux qui font la hauteur de l'image.
    for (const element of [block, place, top, trailing.current, main.current, introBlock.current]) if (element) observer.observe(element)
    return () => observer.disconnect()
  }, [title, back, followTitle])

  const resetScroll = useCallback(() => {
    const scroller = main.current
    const block = stickyBlock.current
    if (!scroller || !block) return
    const top = Number.parseFloat(getComputedStyle(block).top) || 0
    scroller.scrollTop = Math.min(scroller.scrollTop, block.offsetTop - top)
  }, [])
  const context = useMemo(() => resetScroll, [resetScroll])

  // Jamais d'écriture sur la racine : elle porte tout le contenu qui défile, que Chrome mobile repeindrait à chaque frame
  // (surfaces qui se décalent). La parallaxe passe par `animation-timeline` (index.css) ; sans scroll-timeline, le repli
  // écrit sur l'image, le titre et la barre.
  const onScroll = (event: React.UIEvent<HTMLElement>) => {
    const distance = heroHeight - BAR_HEIGHT
    const top = event.currentTarget.scrollTop
    // Au rebond, le titre descend avec l'image.
    if ((top < 0 || rebound.current) && mover.current) mover.current.style.translate = top < 0 ? `0 ${-top}px` : ''
    rebound.current = top < 0
    mover.current?.toggleAttribute('data-docked', top >= travel.current.rise)
    followTitle(top)
    if (supportsScrollTimeline) return
    setStyleVar(heroImage.current, '--jo-parallax-scroll', `${top}px`)
    setStyleVar(bar.current, '--jo-parallax-progress', String(Math.min(1, Math.max(0, top / distance))))
  }

  const barHeight = `calc(var(--jo-safe-top, 0px) + ${BAR_HEIGHT}px)`
  return (
    <ScreenFrame
      bottomNav={bottomNav}
      overlay={overlay}
      className={cn('jo-parallax', className)}
      style={{ '--jo-parallax-hero': `${heroHeight}px`, '--jo-parallax-distance': `${heroHeight - BAR_HEIGHT}px` } as React.CSSProperties}
    >
      {banner && <div className="pointer-events-auto relative z-[12] flex-none">{banner}</div>}
      <div className={cn('relative flex min-h-0 flex-1 flex-col', banner && 'jo-under-banner')}>
      <div className="relative min-h-0 flex-1">
      {/* Sans `overscroll-contain` (écart web du 2026-11-12) : en haut du défilement, le geste rejoint la page et le
          navigateur mobile peut rafraîchir, comme sur les écrans `Screen` (Fiche sujet, Profil, Fiche joueur). */}
      <main ref={main} onScroll={onScroll} className={cn('jo-parallax-scroller jo-no-scrollbar h-full overflow-y-auto', !hasContent && 'flex flex-col')}>
        <div className="relative overflow-hidden bg-jo-surface" style={{ height: heroHeight, minHeight: hasContent ? undefined : HERO_MIN_HEIGHT }}>
          {image && <img ref={heroImage} src={image} alt="" className="jo-parallax-image absolute inset-0 size-full object-cover" />}
          <div className="absolute inset-0 bg-linear-to-t from-jo-bg via-jo-bg/40 to-transparent" />
          {/* Identité centrée (Profil, Fiche joueur) : 24 px entre l'avatar, dont le cadre de rang déborde, et le pseudonyme. */}
          <div ref={heroTitle} className={cn('absolute inset-x-4 bottom-3 grid', centered ? 'gap-6 justify-items-center text-center' : 'gap-1')}>
            {eyebrow && <div className="jo-hero-eyebrow jo-type-caption font-semibold">{eyebrow}</div>}
            {/* Gabarit du titre : il en réserve la place, le titre lui-même est sur la barre. */}
            <span ref={slot} aria-hidden className={cn('jo-hero-slot jo-type-title-1 flex min-w-0 items-center gap-1', centered && 'justify-center')}>
              <span className="-my-1 min-w-0 truncate py-1">{title}</span>
              {premium && <PremiumBadge size={22} />}
              {official && <OfficialBadge size={22} />}
            </span>
          </div>
        </div>
        {intro && <div ref={introBlock} className={cn('flex-none px-4 pt-1', hasContent ? 'pb-2' : 'pb-5')}>{intro}</div>}
        {sticky && (
          <div ref={stickyBlock} className="sticky z-10 bg-jo-bg" style={{ top: barHeight }}>
            {sticky}
          </div>
        )}
        {/* Colonne : la page d'onglet (`TabPanel`) s'étire jusqu'en bas, même sous un contenu court. */}
        {hasContent && (
          <div ref={content} className="flex flex-col">
            <ParallaxScrollContext.Provider value={context}>{children}</ParallaxScrollContext.Provider>
          </div>
        )}
      </main>
      <FloatingSlot className={cn('right-4 z-10', !bottomNav && !bottomBar ? FLOATING_WITHOUT_NAV : 'bottom-4')}>{floating}</FloatingSlot>
      </div>
      <div ref={bar} className="pointer-events-none absolute inset-x-0 top-0 z-10" style={{ height: barHeight }}>
        {/* La barre d'état reste lisible sur n'importe quelle image : voile épinglé à l'écran, qui ne suit ni le tiré ni
            l'image, et s'efface quand la barre devient opaque. */}
        <div aria-hidden className="jo-parallax-scrim absolute inset-x-0 top-0 h-28 bg-linear-to-b from-jo-bg/80 to-transparent" />
        <div className="jo-parallax-bar absolute inset-0 bg-jo-bg" />
        <div className="jo-parallax-buttons absolute inset-x-0 bottom-0 flex h-[var(--jo-size-top-bar)] items-center justify-between gap-2 px-3">
          <span ref={leading} className="pointer-events-auto flex">{back !== undefined && <IconButton icon={CaretLeftIcon} label={t('ds.backTo', { back })} media className="rtl:[&>svg]:rotate-180" onClick={onBack} />}</span>
          <span ref={trailing} className="pointer-events-auto flex gap-2">{actions}</span>
        </div>
        <div ref={mover} className="jo-hero-name" data-centered={centered || undefined}>
          <h1 ref={name} className={cn('jo-type-title-1 flex items-center gap-1', centered && 'justify-center')}>
            <span className="-my-1 min-w-0 truncate py-1">{title}</span>
            {premium && <PremiumBadge size={22} />}
            {official && <OfficialBadge size={22} />}
          </h1>
        </div>
      </div>
      </div>
      {bottomBar && <BottomBar safeArea={!bottomNav}>{bottomBar}</BottomBar>}
    </ScreenFrame>
  )
}
