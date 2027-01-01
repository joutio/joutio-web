import { useLayoutEffect, useRef, useState } from 'react'
import { OfficialBadge } from '../atoms/premium-badge'
import { cn } from '../lib/cn'

export type TopicNameProps = {
  title: string
  official: boolean
  /** Côté du badge, en px. */
  badgeSize?: number
  /** `start` sous une image (`SeekerCard`) ; centré sous un visuel (`TopicTile`). */
  align?: 'center' | 'start'
}

/** Lignes au plus. */
const LINES = 2

/** Le nom coupé à `length` caractères ; sans coupe, le nom entier. */
const cutName = (title: string, length: number | undefined) => (length === undefined ? title : `${Array.from(title).slice(0, length).join('').trimEnd()}…`)

/**
 * Nom d'un sujet, sur deux lignes au plus. Le badge Officiel suit le dernier mot, ou l'ellipse d'un nom trop long :
 * il est toujours visible. `line-clamp` l'emporterait avec la fin du nom, la coupe est donc mesurée avec lui, avant l'affichage
 * puis à chaque changement de largeur.
 */
export function TopicName({ title, official, badgeSize = 14, align = 'center' }: TopicNameProps) {
  const box = useRef<HTMLSpanElement>(null)
  const [length, setLength] = useState<number>()

  useLayoutEffect(() => {
    const element = box.current
    if (!official || !element) return
    const measure = () => {
      const probe = element.cloneNode(true) as HTMLElement
      const [head, tail] = [probe.firstChild, probe.querySelector('[data-tail]')?.firstChild]
      if (!head || !tail) return
      Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', width: getComputedStyle(element).width })
      element.after(probe)
      const limit = Number.parseFloat(getComputedStyle(probe).lineHeight) * LINES + 1
      const fits = (count: number | undefined) => {
        const text = Array.from(cutName(title, count))
        head.textContent = text.slice(0, -1).join('')
        tail.textContent = text.at(-1) ?? ''
        return probe.offsetHeight <= limit
      }
      let kept: number | undefined
      if (!fits(undefined)) {
        let [low, high] = [0, Array.from(title).length]
        while (low < high) {
          const middle = Math.ceil((low + high) / 2)
          if (fits(middle)) low = middle
          else high = middle - 1
        }
        kept = low
      }
      probe.remove()
      setLength(kept)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    // Une police encore en chargement change la largeur du texte, pas celle de la boîte.
    let mounted = true
    if (document.fonts?.status === 'loading') void document.fonts.ready.then(() => mounted && measure())
    return () => {
      mounted = false
      observer.disconnect()
    }
  }, [title, official, badgeSize])

  if (!official) return <span className={cn('line-clamp-2 w-full break-words', align === 'center' ? 'text-center' : 'text-start')}>{title}</span>
  const shown = Array.from(cutName(title, length))
  return (
    <span ref={box} className={cn('block w-full break-words', align === 'center' ? 'text-center' : 'text-start')}>
      {shown.slice(0, -1).join('')}
      {/* Le dernier caractère et le badge ne se séparent pas : jamais un badge seul à la ligne. */}
      <span data-tail className="whitespace-nowrap">
        {shown.at(-1)}
        <OfficialBadge size={badgeSize} className="ml-1 inline-block align-[-2px]" />
      </span>
    </span>
  )
}
