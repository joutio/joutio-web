import { setStyleVar } from './style-var'

/** Largeur qu'il faudrait au titre et à son badge pour ne rien tronquer, quelle que soit celle qu'ils ont. */
function naturalWidth(element: HTMLElement) {
  const label = element.querySelector<HTMLElement>('.truncate') ?? element
  return label.scrollWidth + element.offsetWidth - label.offsetWidth
}

/**
 * Les deux places d'un titre qui se replie, en largeur visible : `large` au repos, `room` dans la barre, à l'échelle `scale`.
 * `data-long` : il ne tient pas dans l'une des deux, sa largeur suit donc le repli (`jo-title-width`).
 */
export function fitTitle(element: HTMLElement | null, large: number, room: number, scale: number) {
  if (!element) return
  setStyleVar(element, '--jo-title-large', `${large}px`)
  setStyleVar(element, '--jo-title-room', `${Math.max(0, room)}px`)
  setStyleVar(element, '--jo-title-scale', String(scale))
  element.toggleAttribute('data-long', naturalWidth(element) > Math.min(large, room / scale))
}
