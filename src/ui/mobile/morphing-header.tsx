import { CaretLeftIcon } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { setStyleVar, supportsScrollTimeline } from '../lib/style-var'
import { IconButton } from '../primitives/icon-button'
import { tokens } from '../tokens.generated'
import { useT } from '@/lib/i18n'

/** Barre fixe d'un écran à grand titre (`navigation.md` § MorphingHeader). */
export const MORPHING_BAR_HEIGHT = tokens.size.topBar
/** Rangée du grand titre sous la barre : aussi la course du repli. */
export const LARGE_TITLE_HEIGHT = 52
/** Ligne du sous-titre, ajoutée à la rangée. */
export const SUBTITLE_HEIGHT = 20
/** 34 px → 17 px ; sous-titre 15 px → 13 px. */
const TITLE_SCALE = 0.5
const SUBTITLE_SCALE = 13 / 15
/** Rangée partagée avec un sous-titre : écart sous la barre et hauteur du titre (comme `.jo-morph-title-over`). */
const OVER_TITLE_TOP = 5.5
const OVER_TITLE_HEIGHT = 41
/** Haut du bloc replié titre + sous-titre, centré dans la barre. */
const COLLAPSED_TOP = (MORPHING_BAR_HEIGHT - OVER_TITLE_HEIGHT * TITLE_SCALE - SUBTITLE_HEIGHT * SUBTITLE_SCALE) / 2
/** Montée du centre de chaque ligne jusqu'à sa place dans la barre, sans puis avec sous-titre. */
const TITLE_RISE = -(MORPHING_BAR_HEIGHT + LARGE_TITLE_HEIGHT) / 2
const TITLE_RISE_WITH_SUBTITLE = COLLAPSED_TOP + (OVER_TITLE_HEIGHT * TITLE_SCALE) / 2 - (MORPHING_BAR_HEIGHT + OVER_TITLE_TOP + OVER_TITLE_HEIGHT / 2)
const SUBTITLE_RISE =
  COLLAPSED_TOP +
  OVER_TITLE_HEIGHT * TITLE_SCALE +
  (SUBTITLE_HEIGHT * SUBTITLE_SCALE) / 2 -
  (MORPHING_BAR_HEIGHT + OVER_TITLE_TOP + OVER_TITLE_HEIGHT + SUBTITLE_HEIGHT / 2)
/** Tiré vers le bas : course au bout de laquelle le titre a atteint sa plus grande taille (1,08). */
const PULL_RANGE = 100
const MAX_STRETCH = 0.08
/** Marge du titre, marges des actions, écart entre elles et entre le retour et le titre. */
const GUTTER = 16
const LEFT_EDGE = 8
const RIGHT_EDGE = 12
const GAP = 8
/** Délai avant de rendre sa place au grand titre quand un champ perd le focus : le toucher en cours aboutit d'abord. */
const EXPAND_DELAY = 200
/** Sans `animation-timeline` : défilement à partir duquel le titre bascule dans la barre. */
const SNAP_OFFSET = 8
/** Ce qui ouvre le clavier. */
const FIELD = 'input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit],[type=file]), textarea, [contenteditable="true"]'

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/**
 * Annonce d'un changement de page d'un pager (`TabsScrollView`), avant que sa hauteur suive : l'en-tête garde son état.
 * `height` : hauteur qu'aura le contenu de l'écran. `keep`, posé par l'en-tête, replace le défilement ensuite.
 */
export const PAGES_EVENT = 'jo-pages'
export type PagesDetail = { height: number; keep?: () => void }

/**
 * Opacité du filet sous l'en-tête d'un `Screen`. Sous un grand titre il n'apparaît qu'une fois le titre replié, sans
 * fondu ; ailleurs, et sous un titre tenu replié, sur les 8 premiers pixels de défilement.
 */
export function headerEdge(scroller: HTMLElement, offset = scroller.scrollTop): number {
  const range = Number(scroller.dataset.joMorph)
  if (!range) return clamp(offset / 8)
  return offset >= range - 0.5 ? 1 : 0
}

/**
 * Contenu tiré vers le bas : le titre grossit un peu. Au rebond il descend avec le contenu (`follows`) ; sur un écran qui
 * se rafraîchit il reste en place et la pastille passe dessous.
 */
export function stretchTitle(title: HTMLElement | null | undefined, distance: number, { follows = true, animated = false } = {}): void {
  if (!title) return
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  title.style.transition = animated ? 'translate 280ms cubic-bezier(0.22, 1, 0.36, 1), scale 280ms cubic-bezier(0.22, 1, 0.36, 1)' : ''
  title.style.translate = follows && distance > 0 ? `0 ${distance}px` : ''
  title.style.scale = distance > 0 && !still ? String(1 + MAX_STRETCH * Math.min(1, distance / PULL_RANGE)) : ''
}

export type MorphingHeaderProps = {
  title: string
  /** Contexte de la page sous le titre ; il le suit dans la barre. */
  subtitle?: string
  /** Après le titre, réduit avec lui (badge Premium). */
  badge?: ReactNode
  /** Nom de la page précédente : pose le chevron de retour, à la place de `leftAction`. */
  back?: string
  onBack?: () => void
  leftAction?: ReactNode
  rightAction?: ReactNode
  /** Logo dans la barre au repos : il s'efface quand le titre y arrive (Accueil). */
  brand?: ReactNode
  /** Rien ne défile d'un bloc (pages à balayer pleine hauteur) : le titre reste dans la barre. */
  compact?: boolean
  className?: string
}

/**
 * En-tête à grand titre, façon « Large Title » d'iOS (`navigation.md` § MorphingHeader) : un **seul** titre, 34 px sous la
 * barre, qui monte dans la barre de 64 px et rétrécit à 17 px au fil du défilement, **toujours aligné à gauche** (après le
 * retour, sinon à la marge). Posé dans `header` d'un `Screen` : la source de défilement est le `main` de l'écran, qui
 * reçoit la place du grand titre. Le titre reste replié tant qu'un champ de l'écran a le focus. Le compositeur anime
 * (`animation-timeline`) ; sans ce support, le titre bascule d'un état à l'autre en transition CSS. Aucun calcul par
 * image ni état React pendant le défilement.
 */
export function MorphingHeader({ title, subtitle, badge, back, onBack, leftAction, rightAction, brand, compact = false, className }: MorphingHeaderProps) {
  const t = useT()
  const root = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const context = useRef<HTMLParagraphElement>(null)
  const logo = useRef<HTMLDivElement>(null)
  const left = useRef<HTMLDivElement>(null)
  const right = useRef<HTMLDivElement>(null)
  const hasSubtitle = Boolean(subtitle)

  useLayoutEffect(() => {
    const bar = root.current
    const text = heading.current
    if (!bar || !text) return
    const second = context.current
    const mark = logo.current
    const screen = bar.closest<HTMLElement>('[data-jo-screen]')
    const scroller = screen?.querySelector<HTMLElement>(':scope > div > main')
    const range = LARGE_TITLE_HEIGHT + (second ? SUBTITLE_HEIGHT : 0)
    const rise = second ? TITLE_RISE_WITH_SUBTITLE : TITLE_RISE
    let shift = 0
    let expand = 0
    let collapsed = compact
    /** Replié parce que la page d'onglet affichée tient à l'écran : rien à défiler, le titre ne doit pas revenir. */
    let held = false
    /** Course ajoutée sous un contenu qui dépasse de moins que la course du titre. */
    let extra = 0
    /** Le pager n'a pas encore sa nouvelle hauteur : rien à mesurer. */
    let paging = false
    let stretched = false
    // Le défilement est animé par la feuille de style : ici, on ne lit que la position et on n'écrit qu'aux changements
    // d'état (rebond de Safari ; sans `animation-timeline`, bascule unique repliée ou dépliée, en transition CSS).
    const onScroll = () => {
      if (!scroller) return
      const top = scroller.scrollTop
      if (!supportsScrollTimeline) bar.toggleAttribute('data-scrolled', top > SNAP_OFFSET)
      const pulled = collapsed ? 0 : -top
      if (pulled <= 0 && !stretched) return
      stretched = pulled > 0
      stretchTitle(text, pulled)
      if (second) second.style.translate = stretched ? `0 ${pulled}px` : ''
    }
    // À chaque changement de mise en page, jamais au défilement : un contenu qui tient ne défile pas ; un contenu qui
    // dépasse de moins que la course du titre la reçoit en entier, pour que le titre monte jusqu'au bout.
    const fill = () => {
      if (!scroller || paging) return
      if (held && scroller.scrollHeight > scroller.clientHeight) {
        held = false
        collapsed = compact || taken(document.activeElement)
        reserve()
        if (!collapsed) scroller.scrollTop += range
        return
      }
      const over = scroller.scrollHeight - extra - scroller.clientHeight
      const next = !collapsed && over > 0 && over < range ? range - over : 0
      if (next === extra) return
      extra = next
      setStyleVar(scroller, '--jo-morph-extra', `${next}px`)
    }
    // Changement d'onglet : replié, il le reste, que la nouvelle page soit longue ou tienne à l'écran.
    const onPages = (event: Event) => {
      if (!scroller || compact) return
      const { detail } = event as CustomEvent<PagesDetail>
      if (!held && scroller.scrollTop < range - 0.5) return
      const top = held ? range + scroller.scrollTop : scroller.scrollTop
      held = detail.height + (collapsed ? range : 0) <= scroller.clientHeight
      collapsed = held || taken(document.activeElement)
      paging = true
      reserve()
      detail.keep = () => {
        paging = false
        fill()
        if (!collapsed) scroller.scrollTop = Math.max(range, top)
        onScroll()
      }
    }
    // Replier rend la place du grand titre : la position suit, pour que rien ne glisse sous ce qui est collé.
    const reserve = () => {
      bar.toggleAttribute('data-collapsed', collapsed)
      if (!scroller) return
      const next = collapsed ? 0 : range
      const previous = Number(scroller.dataset.joMorph ?? next)
      const top = previous === next ? 0 : scroller.scrollTop
      scroller.dataset.joMorph = String(next)
      setStyleVar(scroller, '--jo-morph-height', `${next}px`)
      if (previous !== next) scroller.scrollTop = next === 0 ? Math.max(0, top - previous) : top > 0 ? top + next : 0
      fill()
      onScroll()
    }
    const taken = (element: Element | null) => Boolean(element?.matches(FIELD) && !element.closest('[data-jo-search]') && scroller?.contains(element))
    const onFocus = (event: Event) => {
      if (!(event.target instanceof Element) || !taken(event.target)) return
      clearTimeout(expand)
      collapsed = true
      reserve()
    }
    const onBlur = () => {
      clearTimeout(expand)
      expand = window.setTimeout(() => {
        if (taken(document.activeElement)) return
        collapsed = compact || held
        reserve()
      }, EXPAND_DELAY)
    }
    const measure = () => {
      const width = bar.clientWidth
      const rtl = getComputedStyle(text).direction === 'rtl'
      const leading = left.current?.offsetWidth ?? 0
      const trailing = right.current?.offsetWidth ?? 0
      const start = leading ? LEFT_EDGE + leading + GAP : GUTTER
      const end = trailing ? RIGHT_EDGE + trailing + GAP : GUTTER
      // Un titre long est tronqué dès sa grande taille, à ce que la barre saura loger une fois réduit.
      const room = width - start - end
      text.style.maxWidth = `${Math.min(width - 2 * GUTTER, room / TITLE_SCALE)}px`
      if (second) second.style.maxWidth = `${Math.min(width - 2 * GUTTER, room / SUBTITLE_SCALE)}px`
      shift = (start - GUTTER) * (rtl ? -1 : 1)
      for (const element of [text, second]) setStyleVar(element, '--jo-morph-x', `${shift}px`)
    }
    for (const element of [text, second, mark]) setStyleVar(element, '--jo-morph-range', `${range}px`)
    setStyleVar(text, '--jo-morph-y', `${rise}px`)
    setStyleVar(text, '--jo-morph-scale', String(TITLE_SCALE))
    setStyleVar(second, '--jo-morph-y', `${SUBTITLE_RISE}px`)
    setStyleVar(second, '--jo-morph-scale', String(SUBTITLE_SCALE))
    measure()
    // Contenu et fenêtre : tout ce qui change ce qui dépasse.
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(fill)
    const watch = () => {
      sizes?.disconnect()
      if (!scroller) return
      for (const element of [scroller, ...scroller.children]) sizes?.observe(element)
    }
    const children = new MutationObserver(() => {
      watch()
      fill()
    })
    if (scroller) {
      scroller.addEventListener('scroll', onScroll, { passive: true })
      scroller.addEventListener(PAGES_EVENT, onPages)
      screen?.addEventListener('focusin', onFocus)
      screen?.addEventListener('focusout', onBlur)
      collapsed = compact || taken(document.activeElement)
      reserve()
      watch()
      children.observe(scroller, { childList: true })
      // L'animation ne naît qu'une fois la chronologie déclarée : créée avant (un recalcul de style forcé ailleurs),
      // elle reste en pause, sur Chromium comme sur WebKit.
      for (const element of [text, second, mark]) element?.setAttribute('data-armed', '')
    }
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    for (const element of [bar, text, left.current, right.current]) if (element) observer?.observe(element)
    return () => {
      clearTimeout(expand)
      observer?.disconnect()
      sizes?.disconnect()
      children.disconnect()
      if (!scroller) return
      scroller.removeEventListener(PAGES_EVENT, onPages)
      delete scroller.dataset.joMorph
      for (const element of [text, second, mark]) element?.removeAttribute('data-armed')
      scroller.removeEventListener('scroll', onScroll)
      screen?.removeEventListener('focusin', onFocus)
      screen?.removeEventListener('focusout', onBlur)
    }
  }, [title, hasSubtitle, compact])

  const leading =
    back === undefined ? leftAction : <IconButton icon={CaretLeftIcon} label={t('ds.backTo', { back })} className="rtl:[&>svg]:rotate-180" onClick={onBack} />

  return (
    <header ref={root} className={cn('jo-morph relative flex items-center justify-between', className)} style={{ height: MORPHING_BAR_HEIGHT }}>
      <div ref={left} className="ml-2 flex flex-none items-center gap-2 empty:ml-0">{leading}</div>
      {brand && (
        <div ref={logo} className="jo-morph-brand">
          {brand}
        </div>
      )}
      {/* Fond plein et fondu : un titre long passe dessous pendant sa montée, à vitesse constante. */}
      <div
        ref={right}
        className="relative z-30 mr-3 ml-auto flex flex-none items-center gap-2 self-stretch bg-jo-bg empty:mr-0 has-[>*]:before:pointer-events-none has-[>*]:before:absolute has-[>*]:before:inset-y-0 has-[>*]:before:right-full has-[>*]:before:w-6 has-[>*]:before:bg-linear-to-r has-[>*]:before:from-jo-bg/0 has-[>*]:before:to-jo-bg"
      >{rightAction}</div>
      {/* Après les actions dans le DOM, mais sans capter leurs clics (`pointer-events: none`). */}
      <h1 ref={heading} data-jo-morph-title className={cn('jo-morph-title', hasSubtitle && 'jo-morph-title-over')}>
        <span className="truncate">{title}</span>
        {badge}
      </h1>
      {hasSubtitle && (
        <p ref={context} className="jo-morph-subtitle">
          {subtitle}
        </p>
      )}
    </header>
  )
}
