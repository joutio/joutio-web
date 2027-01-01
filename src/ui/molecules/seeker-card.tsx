import { StarIcon } from '@phosphor-icons/react'
import { categoryKey, tierKey } from '@joutio/client/core/i18n'
import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { Avatar } from '../atoms/avatar'
import { Badge } from '../atoms/badge'
import { CategoryIcon } from '../atoms/category-icon'
import { Pill } from '../atoms/pill'
import { Stat } from '../atoms/stat'
import { TimerRing } from '../atoms/timer-ring'
import { cn } from '../lib/cn'
import { categoryColor } from '../lib/tokens'
import { tokens, type CategoryCode, type TierCode } from '../tokens.generated'
import { TopicName } from './topic-name'

/** Le sujet que le joueur a choisi. */
type ChosenTopic = {
  topic: string
  category: CategoryCode
  /** Bannière du sujet. Absente : son pictogramme, puis la couleur et l'icône de l'univers. */
  banner?: string
  pictogram?: string
  /** Sujet de l'équipe : badge officiel après son nom. */
  official?: boolean
}

/** Sans `topic`, le sujet est au hasard : il n'est tiré qu'au début de la partie, la carte n'en montre donc rien. */
type RandomTopic = { [Key in keyof ChosenTopic]?: undefined }

export type SeekerCardProps = (ChosenTopic | RandomTopic) & {
  name: string
  src?: string
  tier: TierCode
  rating: number
  /** Pays déjà formaté (« 🇫🇷 France ») ; absent si le joueur ne l'affiche pas. */
  country?: string
  /** Titre porté (« Alchimiste ») ; absent s'il n'en porte pas. */
  title?: string
  /** Sa part de victoires, déjà composée (« 58 % »). */
  wins: string
  /** Ses parties jouées, tous sujets, déjà composées (« 1 204 »). */
  games: string
  /** Elo gagné en cas de victoire. */
  stake: number
  /** Secondes avant la fin de sa recherche. Absentes : il est partant, sans décompte. */
  seconds?: number
  /** Durée d'une recherche, pour l'anneau. */
  total?: number
  /** Bonus d'XP de cette partie, déjà composé (« XP +50 % »). */
  bonus?: string
  className?: string
}

/** Au-delà, le nom passe au corps inférieur : deux lignes en montrent davantage. */
const LONG_TOPIC = 40

const UNIVERSES = Object.keys(tokens.category) as CategoryCode[]

/** Mur du sujet au hasard : tous les univers, répétés au-delà du bas de l'image pour s'y fondre comme une photo. */
const WALL = Array.from({ length: 30 }, (_, index) => UNIVERSES[index % UNIVERSES.length]!)

/** Pastille de l'en-tête : le voile des boutons posés sur une image, elle se lit sur toute bannière. */
const HEADER_PILL = 'jo-type-callout inline-flex h-8 items-center gap-1.5 rounded-jo-full bg-jo-media-scrim px-3 font-semibold text-jo-on-media'

const CELL = 'rounded-none bg-transparent py-0'

/**
 * Un joueur qui cherche un adversaire, en deux parties. En haut, à quoi on joue, comme l'en-tête de la fiche sujet :
 * l'image franche, fondue au pied, l'univers et le nom dessus. Dessous, contre qui, dans un bloc d'un autre ton : le joueur,
 * puis ses chiffres et l'Elo à gagner. La taille vient de `SwipeDeck` ; sur un écran court, seul le haut cède de la hauteur.
 */
export function SeekerCard({ name, src, tier, rating, country, title, topic, category, banner, pictogram, official = false, wins, games, stake, seconds, total = 60, bonus, className }: SeekerCardProps) {
  const t = useT()
  const [failed, setFailed] = useState<readonly string[]>([])
  const image = [banner, pictogram].find((url): url is string => Boolean(url) && !failed.includes(url as string))
  return (
    <article className={cn('relative flex size-full flex-col overflow-hidden rounded-jo-xl bg-jo-bg text-left', className)}>
      <div className="relative flex min-h-0 flex-1 flex-col justify-between gap-2 p-4">
        <div aria-hidden className="absolute inset-0 grid place-items-center overflow-hidden text-jo-on-accent" style={category && !image ? { backgroundColor: categoryColor(category) } : undefined}>
          {image ? (
            <img src={image} alt="" draggable={false} onError={() => setFailed((list) => [...list, image])} className="absolute inset-0 size-full object-cover" />
          ) : category ? (
            <CategoryIcon category={category} size={88} weight="fill" className="mb-16 opacity-80" />
          ) : (
            <span className="absolute inset-x-0 top-0 grid grid-cols-6">
              {WALL.map((universe, index) => (
                <span key={index} className="grid aspect-square place-items-center" style={{ backgroundColor: categoryColor(universe) }}>
                  <CategoryIcon category={universe} size={26} weight="fill" className="opacity-80" />
                </span>
              ))}
            </span>
          )}
        </div>
        {/*
          Les deux fondus de la fiche sujet (`ParallaxScreen`), vers le même fond de page. Celui du bas est doublé sur sa moitié
          basse et dépasse l'image d'un pixel : il arrive en douceur, sans arrêt net.
        */}
        {/* Sur un simple aplat, le fondu du haut ne ferait qu'une bande. */}
        {(image || !category) && <span aria-hidden className="absolute inset-x-0 top-0 h-20 bg-linear-to-b from-jo-bg/80 to-transparent" />}
        <span aria-hidden className="absolute inset-x-0 top-0 -bottom-px bg-linear-to-t from-jo-bg via-jo-bg/40 to-transparent" />
        <span aria-hidden className="absolute inset-x-0 -bottom-px h-1/2 bg-linear-to-t from-jo-bg to-transparent" />
        <div className="relative flex items-center justify-between">
          {bonus && (
            <span className={HEADER_PILL}>
              <StarIcon size={16} weight="fill" aria-hidden className="text-jo-accent" />
              {bonus}
            </span>
          )}
          {seconds !== undefined && (
            <span className={cn(HEADER_PILL, 'ml-auto')}>
              <TimerRing seconds={seconds} total={total} />
              <span className="tabular-nums">{seconds} s</span>
            </span>
          )}
        </div>
        <div className="relative grid grid-cols-1 justify-items-start gap-1">
          {topic !== undefined && category ? (
            <>
              <Pill category={category}>{t(categoryKey(category))}</Pill>
              <h2 className={cn('m-0 w-full', topic.length > LONG_TOPIC ? 'jo-type-title-2 leading-[1.15]' : 'jo-type-title-1 leading-[1.1]')}>
                <TopicName title={topic} official={official} badgeSize={22} align="start" />
              </h2>
            </>
          ) : (
            <>
              <h2 className="jo-type-title-1 m-0 leading-[1.1]">{t('ds.randomTopic')}</h2>
              <span className="jo-type-callout">{t('ds.randomTopicText')}</span>
            </>
          )}
        </div>
      </div>
      <div className="mx-3 mb-3 flex-none rounded-jo-lg bg-jo-surface">
        <div className="flex items-center gap-4 p-3">
          <Avatar name={name} src={src} tier={tier} size="xxl" decorative />
          <div className="grid min-w-0 flex-1 justify-items-start">
            <strong className="jo-type-title-2 max-w-full truncate">{name}</strong>
            {title && <span className="jo-type-callout max-w-full truncate text-jo-muted">{title}</span>}
            <div className="mt-2 flex max-w-full items-center gap-2">
              <Badge variant="tier" tier={tier}>
                {`${t(tierKey(tier))} · ${rating}`}
              </Badge>
              {country && (
                <Pill className="min-w-0">
                  <span className="truncate">{country}</span>
                </Pill>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-jo-border border-t border-jo-border py-3">
          <Stat className={CELL} label={t('profile.wins')} value={wins} compact />
          <Stat className={CELL} label={t('profile.games')} value={games} compact />
          <Stat className={CELL} label={t('ds.eloToWin')} value={`+${stake}`} tone="up" compact />
        </div>
      </div>
      {/* Filet au-dessus de la bannière, qui le couvrirait. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-jo-xl ring-1 ring-jo-border ring-inset" />
    </article>
  )
}
