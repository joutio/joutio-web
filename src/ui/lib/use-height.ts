import { useLayoutEffect, useState } from 'react'

/** Hauteur d'un élément (px), suivie au redimensionnement dès qu'il est monté ; 0 avant la première mesure. */
export function useHeight<T extends HTMLElement = HTMLDivElement>() {
  const [element, ref] = useState<T | null>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    if (!element) return
    const update = () => setHeight(element.offsetHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [ref, height] as const
}
