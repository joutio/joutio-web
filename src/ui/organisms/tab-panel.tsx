import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { useParallaxScrollReset } from '../lib/parallax-scroll'

/** Seul un état vide prend la place restante et s'y centre ; tout autre contenu garde sa hauteur. */
const FILL_EMPTY = '[&>.jo-empty]:min-h-0 [&>.jo-empty]:flex-1 [&>*:has(>.jo-empty:only-child)]:flex-1 [&>*:has(>.jo-empty:only-child)]:content-stretch'

export type TabPage<T extends string> = {
  value: T
  content: ReactNode
}

export type TabPanelProps<T extends string> = {
  pages: readonly TabPage<T>[]
  /** Onglet affiché, partagé avec `Segmented`. */
  value: T
  className?: string
}

/**
 * Contenu de l'onglet affiché, dans le flux de l'écran (`navigation.md` § TabPanel) : on change d'onglet au toucher ou au
 * clavier sur `Segmented`. Il prend la place qui reste, où seul un état vide s'étire.
 */
export function TabPanel<T extends string>({ pages, value, className }: TabPanelProps<T>) {
  const resetScroll = useParallaxScrollReset()
  const shown = useRef(value)
  useLayoutEffect(() => {
    if (shown.current !== value) resetScroll?.()
    shown.current = value
  }, [value, resetScroll])
  return (
    <div key={value} role="tabpanel" className={cn('flex grow flex-col', FILL_EMPTY, className)}>
      {pages.find((page) => page.value === value)?.content}
    </div>
  )
}
