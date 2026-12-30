import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { cn } from '../lib/cn'
import { setStyleVar, supportsScrollTimeline } from '../lib/style-var'
import { fitTitle } from '../lib/title-fit'
import { BarBackButton, BarButton } from '../atoms/bar-button'
import { SearchBar, type SearchFilter } from '../molecules/search-bar'
import { tokens } from '../tokens.generated'
import { useT } from '@/lib/i18n'

/** Barre fixe d'un écran à grand titre (`navigation.md` § MorphingHeader). */
const MORPHING_BAR_HEIGHT = tokens.size.topBar
/** Rangée du grand titre sous la barre : aussi la course du repli. */
const LARGE_TITLE_HEIGHT = 52
/** Ligne du sous-titre, ajoutée à la rangée. */
const SUBTITLE_HEIGHT = 20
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
/** Marge du titre, marges des actions, écart entre le titre replié et les actions. */
const GUTTER = 16
const LEFT_EDGE = 12
const RIGHT_EDGE = 12
const GAP = 8
/** Écart entre le retour et le titre replié. */
const TITLE_GAP = 12
/** Délai avant de rendre sa place au grand titre quand un champ perd le focus : le toucher en cours aboutit d'abord. */
const EXPAND_DELAY = 200
/** Sans `animation-timeline` : défilement à partir duquel le titre bascule dans la barre. */
const SNAP_OFFSET = 8
/** Ce qui ouvre le clavier, hors recherche : un champ de recherche reste à sa place. */
const FIELD = 'input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit],[type=file],[type=search]), textarea, [contenteditable="true"]'

/** Recherche de l'écran : une loupe dans la barre, qui s'étend en champ sur toute la barre. */
export type HeaderSearch = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  /** Nom accessible de la loupe et du champ. */
  label: string
  /** Bouton Filtres, dans la barre ouverte seulement : au repos, `ListSummary` ouvre la même feuille. */
  filter?: SearchFilter
}

type MorphingHeaderProps = {
  /** Contenu qui défile de l'écran : il pilote le titre et lui fait sa place. */
  scroller: HTMLElement | null
  title: string
  /** Contexte de la page sous le titre ; il le suit dans la barre. */
  subtitle?: string
  /** Après le titre, réduit avec lui (badge Premium). */
  badge?: ReactNode
  /** Nom de la page précédente : pose le chevron de retour. */
  back?: string
  onBack?: () => void
  actions?: ReactNode
  search?: HeaderSearch
  /** Logo dans la barre au repos : il s'efface quand le titre y arrive (Accueil). */
  brand?: ReactNode
  /** Rien ne défile d'un bloc (pages pleine hauteur) : le titre reste dans la barre. */
  compact: boolean
}

/**
 * En-tête à grand titre, façon « Large Title » d'iOS (`navigation.md` § MorphingHeader) : un **seul** titre, 34 px sous la
 * barre, qui monte dans la barre de 64 px et rétrécit à 17 px au fil du défilement, **toujours aligné à gauche** (après le
 * retour, sinon à la marge). Interne à `Screen` : la source de défilement est le contenu de l'écran, qui
 * reçoit la place du grand titre. Le titre reste replié tant qu'un champ de l'écran a le focus. Le compositeur anime
 * (`animation-timeline`) ; sans ce support, le titre bascule d'un état à l'autre en transition CSS. Aucun calcul par
 * image ni état React pendant le défilement.
 */
export function MorphingHeader({ scroller, title, subtitle, badge, back, onBack, actions, search, brand, compact }: MorphingHeaderProps) {
  const t = useT()
  const root = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const context = useRef<HTMLParagraphElement>(null)
  const logo = useRef<HTMLDivElement>(null)
  const left = useRef<HTMLDivElement>(null)
  const right = useRef<HTMLDivElement>(null)
  const loupe = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [opened, setOpened] = useState(false)
  // Ouverte tant que le champ a le focus ou qu'une recherche est en cours, aussi au retour sur l'écran.
  const searching = search !== undefined && (opened || search.value !== '')
  const hasSubtitle = Boolean(subtitle)

  useLayoutEffect(() => {
    const bar = root.current
    const text = heading.current
    if (!bar || !text) return
    const second = context.current
    const mark = logo.current
    const range = LARGE_TITLE_HEIGHT + (second ? SUBTITLE_HEIGHT : 0)
    const rise = second ? TITLE_RISE_WITH_SUBTITLE : TITLE_RISE
    let expand = 0
    let collapsed = compact
    /** Course ajoutée sous un contenu qui dépasse de moins que la course du titre. */
    let extra = 0
    // Le défilement est animé par la feuille de style. Sans `animation-timeline` seulement : bascule unique, repliée ou
    // dépliée, en transition CSS.
    const onScroll = () => {
      if (scroller && !supportsScrollTimeline) bar.toggleAttribute('data-scrolled', scroller.scrollTop > SNAP_OFFSET)
    }
    // À chaque changement de mise en page, jamais au défilement : un contenu qui tient ne défile pas ; un contenu qui
    // dépasse de moins que la course du titre la reçoit en entier, pour que le titre monte jusqu'au bout.
    const fill = () => {
      if (!scroller) return
      // Rien à défiler (onglet court après un long) : la chronologie inactive garderait sa dernière image, titre replié.
      bar.toggleAttribute('data-still', !collapsed && scroller.scrollHeight - extra <= scroller.clientHeight)
      const over = scroller.scrollHeight - extra - scroller.clientHeight
      const next = !collapsed && over > 0 && over < range ? range - over : 0
      if (next === extra) return
      extra = next
      setStyleVar(scroller, '--jo-morph-extra', `${next}px`)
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
      if (previous !== next) {
        const given = Math.max(0, top - previous)
        const taken = top > 0 ? top + next : 0
        scroller.scrollTop = next === 0 ? given : taken
      }
      fill()
      onScroll()
    }
    const taken = (element: Element | null) => Boolean(element?.matches(FIELD) && scroller?.contains(element))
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
        collapsed = compact
        reserve()
      }, EXPAND_DELAY)
    }
    const measure = () => {
      const width = bar.clientWidth
      const rtl = getComputedStyle(text).direction === 'rtl'
      const leading = left.current?.offsetWidth ?? 0
      const trailing = right.current?.offsetWidth ?? 0
      const start = leading ? LEFT_EDGE + leading + TITLE_GAP : GUTTER
      const end = trailing ? RIGHT_EDGE + trailing + GAP : GUTTER
      // Deux places : grand, toute la largeur de l'écran ; dans la barre, celle entre le retour et les actions. La feuille
      // de style passe de l'une à l'autre au fil du repli.
      const room = width - start - end
      for (const [element, scale] of [[text, TITLE_SCALE], [second, SUBTITLE_SCALE]] as const) {
        fitTitle(element, width - 2 * GUTTER, room, scale)
      }
      // La loupe, repérée depuis les bords de la barre : le champ s'étend depuis elle.
      const origin = loupe.current
      if (origin) {
        let x = 0
        for (let node: HTMLElement | null = origin; node && node !== bar; node = node.offsetParent as HTMLElement | null) x += node.offsetLeft
        const after = width - x - origin.offsetWidth
        setStyleVar(bar, '--jo-search-start', `${rtl ? after : x}px`)
        setStyleVar(bar, '--jo-search-end', `${rtl ? x : after}px`)
      }
      const shift = (start - GUTTER) * (rtl ? -1 : 1)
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
      scroller.addEventListener('focusin', onFocus)
      scroller.addEventListener('focusout', onBlur)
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
      delete scroller.dataset.joMorph
      for (const element of [text, second, mark]) element?.removeAttribute('data-armed')
      scroller.removeEventListener('scroll', onScroll)
      scroller.removeEventListener('focusin', onFocus)
      scroller.removeEventListener('focusout', onBlur)
    }
  }, [scroller, title, hasSubtitle, compact])

  // Rendu aussitôt : le focus change dans le toucher même, ce que le clavier d'iOS exige.
  const openSearch = () => {
    flushSync(() => setOpened(true))
    input.current?.focus()
  }
  const closeSearch = (keyboard: boolean) => {
    flushSync(() => {
      setOpened(false)
      search?.onChange('')
    })
    // Au toucher, aucun anneau de focus ne doit surgir sur la loupe.
    if (keyboard) loupe.current?.focus()
    else input.current?.blur()
  }

  const leading =
    back === undefined ? null : <BarBackButton label={t('ds.backTo', { back })} onClick={onBack} />

  return (
    <header ref={root} className="jo-morph relative flex items-center justify-between" style={{ height: MORPHING_BAR_HEIGHT }}>
      <div ref={left} inert={searching} className="ml-3 flex flex-none items-center gap-2 empty:ml-0">{leading}</div>
      {brand && (
        <div ref={logo} className="jo-morph-brand">
          {brand}
        </div>
      )}
      <div ref={right} inert={searching} className="relative z-[2] mr-3 ml-auto flex flex-none items-center gap-2 empty:mr-0">
        {search && (
          <span className="jo-search-loupe">
            <BarButton ref={loupe} icon={MagnifyingGlassIcon} label={search.label} onClick={openSearch} />
          </span>
        )}
        {actions}
      </div>
      {/* Après les actions dans le DOM, mais sans capter leurs clics (`pointer-events: none`). */}
      <h1 ref={heading} className={cn('jo-morph-title', hasSubtitle && 'jo-morph-title-over')}>
        <span className="truncate">{title}</span>
        {badge}
      </h1>
      {hasSubtitle && (
        <p ref={context} className="jo-morph-subtitle">
          {subtitle}
        </p>
      )}
      {search && <SearchBar open={searching} value={search.value} onChange={search.onChange} onClose={closeSearch} onFocusChange={setOpened} filter={search.filter} placeholder={search.placeholder} label={search.label} inputRef={input} />}
    </header>
  )
}
