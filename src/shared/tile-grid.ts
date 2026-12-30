import { useLayoutEffect, useState, type RefObject } from 'react'

/**
 * Grille adaptative de vignettes (Sujets, Médias) : colonnes d'au moins 96 px, autant que la largeur en permet, soit 3 sur
 * téléphone et 5 dans la colonne de 626 px de `WebFrame` ; la place restante est répartie entre elles.
 */
export const TILE_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-x-[var(--jo-space-4)] gap-y-[var(--jo-space-5)] px-4'
/** Mêmes valeurs que `TILE_GRID` : gouttières 16 px, écart 12 px, colonne de 96 px au moins. */
const columnsFor = (width: number) => Math.max(1, Math.floor((width - 32 + 12) / (96 + 12)))

/** Vignettes visées par page. */
const PAGE_SIZE = 20

/** Page en rangées pleines : environ 20 vignettes, arrondies au multiple du nombre de colonnes. */
export const pageSizeFor = (columns: number) => columns * Math.ceil(PAGE_SIZE / columns)

/** Colonnes que la grille posera, déduites de la largeur du conteneur avant le premier affichage puis à chaque redimensionnement. */
export function useGridColumns(container: RefObject<HTMLElement | null>, fallback = 3) {
  const [columns, setColumns] = useState(fallback)
  useLayoutEffect(() => {
    const element = container.current
    if (!element) return
    const measure = () => setColumns(columnsFor(element.clientWidth))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [container])
  return columns
}
