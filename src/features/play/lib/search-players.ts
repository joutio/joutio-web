import { useEffect, useState } from 'react'
import { loadAvatarStyle } from '@/shared/avatar'
import { dicebearSvg } from '@/shared/avatar/render'
import type { MapPlayer } from '@/ui'

const POOL = [
  ['Lucas', 'OR'], ['Ines', 'ARGENT'], ['Hugo', 'BRONZE'], ['Nora', 'PLATINE'],
  ['Yanis', 'OR'], ['Kenji', 'EMERAUDE'], ['Sofia', 'FER'], ['Amira', 'DIAMANT'],
  ['Leo', 'BRONZE'], ['Mateo', 'ARGENT'], ['Jade', 'OR'], ['Omar', 'FER'],
  ['Lina', 'PLATINE'], ['Theo', 'ARGENT'], ['Zoe', 'EMERAUDE'], ['Sami', 'BRONZE'],
] as const
/** Styles et fonds du lab (`MAP_PINS`), à tour de rôle ; `null` : avatar de base, les initiales. */
const STYLES = ['micah', null, 'lorelei', 'notionists'] as const
const BACKGROUNDS = ['#ffd9a0', '#c0e8ff', '#c0aede', '#ffd5dc', '#b6e3f4', '#d1d4f9']

const optionsAt = (index: number) => {
  const style = STYLES[index % STYLES.length]
  return style ? { style, backgroundColor: BACKGROUNDS[index % BACKGROUNDS.length] } : null
}

const players = (loaded: boolean): MapPlayer[] =>
  POOL.map(([name, tier], index) => {
    const options = loaded ? optionsAt(index) : null
    return { name, tier, src: options ? `data:image/svg+xml;utf8,${encodeURIComponent(dicebearSvg(options, name))}` : undefined }
  })

/** Joueurs décoratifs de la carte pendant la recherche (le BFF n'expose pas la file d'attente). */
export function useSearchPlayers(): MapPlayer[] {
  const [list, setList] = useState(() => players(false))
  useEffect(() => {
    let active = true
    void Promise.all(STYLES.flatMap((style) => (style ? [loadAvatarStyle(style)] : []))).then(() => active && setList(players(true)))
    return () => {
      active = false
    }
  }, [])
  return list
}
