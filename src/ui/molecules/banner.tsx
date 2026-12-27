import { ArrowClockwiseIcon, CheckCircleIcon, InfoIcon, RobotIcon, SwordIcon, WarningIcon, WifiSlashIcon, type Icon } from '@phosphor-icons/react'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { Button } from '../atoms/button'
import { useT, type MessageKey } from '@/lib/i18n'

export type BannerTone = 'error' | 'warning' | 'success' | 'info' | 'live' | 'training'

/** États de la bannière de connexion globale (`etats-systeme.md`) : réseau et temps réel. */
export type BannerConnection = 'offline' | 'reconnecting' | 'retrying' | 'failed' | 'restored'

/** Teinte posée sur `bg` : la bande reste opaque sous la barre d'état. */
const TONES: Record<BannerTone, { icon: Icon; iconClass: string; tint: string; filledAction?: boolean; fill?: boolean }> = {
  error: { icon: WifiSlashIcon, iconClass: 'text-jo-wrong', tint: 'bg-jo-wrong/12' },
  warning: { icon: WarningIcon, iconClass: 'text-jo-accent-ink', tint: 'bg-jo-accent/12', fill: true },
  success: { icon: CheckCircleIcon, iconClass: 'text-jo-correct', tint: 'bg-jo-correct/12', fill: true },
  info: { icon: InfoIcon, iconClass: 'text-jo-muted', tint: 'bg-jo-raised' },
  live: { icon: SwordIcon, iconClass: 'text-jo-accent-ink', tint: 'bg-jo-warm', filledAction: true, fill: true },
  training: { icon: RobotIcon, iconClass: 'text-jo-accent-ink', tint: 'bg-jo-warm' },
}

const CONNECTION: Record<BannerConnection, { title: MessageKey; message: MessageKey; icon: Icon }> = {
  offline: { title: 'search.offline', message: 'ds.offlineText', icon: WifiSlashIcon },
  reconnecting: { title: 'ds.reconnecting', message: 'ds.reconnectingText', icon: ArrowClockwiseIcon },
  retrying: { title: 'ds.retrying', message: 'ds.retryingText', icon: WifiSlashIcon },
  failed: { title: 'ds.stillOffline', message: 'ds.stillOfflineText', icon: WifiSlashIcon },
  restored: { title: 'ds.restored', message: 'ds.restoredText', icon: CheckCircleIcon },
}

type BannerAction = { label: string; onClick?: () => void; loading?: boolean }

export type BannerProps =
  | {
      /** Bannière de connexion : textes, icône, ton et Réessayer viennent de l'état. */
      connection: BannerConnection
      onRetry?: () => void
      className?: string
      /** Sans annonce automatique aux lecteurs d'écran : un message qui change chaque seconde, annoncé une fois par l'écran. */
      silent?: boolean
      tone?: never
      title?: never
      message?: never
      icon?: never
      visual?: never
      action?: never
    }
  | {
      connection?: never
      onRetry?: never
      tone?: BannerTone
      title: string
      message?: string
      icon?: Icon
      /** À la place de l'icône, par exemple le pictogramme du sujet (`TopicVisual`). */
      visual?: ReactNode
      /** `loading` : nouvelle tentative en cours (roue, bouton inactif). */
      action?: BannerAction
      className?: string
      /** Sans annonce automatique aux lecteurs d'écran : un message qui change chaque seconde, annoncé une fois par l'écran. */
      silent?: boolean
    }

/**
 * Bande pleine largeur, tout en haut de la fenêtre, au-dessus de la barre du haut qu'elle pousse vers le bas.
 * Pas une carte : ni rayon ni marge, un filet en bas. Sur mobile, elle remonte sous la barre d'état : sa bande de safe
 * area haute reste fixe, seul son contenu se déplie et se replie dessous. Repliée, elle mesure exactement la safe area :
 * l'écran, remonté d'autant sous elle (`jo-under-banner`), ne fait aucun saut à son arrivée ni à son départ. Avec
 * `connection`, c'est la bannière de connexion globale. Dans le flux de l'écran, utiliser `Notice`.
 */
export function Banner(props: BannerProps) {
  const t = useT()
  let tone: BannerTone
  let title: string
  let message: string | undefined
  let icon: Icon | undefined
  let action: BannerAction | undefined
  let visual: ReactNode
  if (props.connection) {
    const restored = props.connection === 'restored'
    const connection = CONNECTION[props.connection]
    title = t(connection.title)
    message = t(connection.message)
    icon = connection.icon
    tone = restored ? 'success' : 'error'
    action = restored ? undefined : { label: t('common.retry'), onClick: props.onRetry, loading: props.connection === 'retrying' }
  } else {
    ;({ title, message, icon, visual, action } = props)
    tone = props.tone ?? 'error'
  }
  const { icon: toneIcon, iconClass, tint, filledAction, fill } = TONES[tone]
  const IconComponent = icon ?? toneIcon

  return (
    <div role={props.silent ? undefined : 'status'} className={cn('jo-banner relative w-full flex-none pt-[var(--jo-safe-top,0px)]', props.className)}>
      <div aria-hidden className={cn('jo-banner-surface absolute inset-0 border-b bg-jo-bg', tone === 'training' ? 'border-jo-accent' : 'border-jo-border')}>
        <div className={cn('absolute inset-0', tint)} />
      </div>
      <div className="jo-banner-row relative"><div className="min-h-0 overflow-hidden"><div className="jo-banner-content flex min-h-[var(--jo-size-top-bar)] items-center gap-3 py-2 pr-3 pl-4">
        {visual ?? <IconComponent size={22} weight={fill ? 'fill' : 'regular'} className={cn('flex-none', iconClass)} aria-hidden />}
        <div className="grid min-w-0 flex-1">
          <strong className={cn('jo-type-callout truncate font-semibold', tone === 'training' ? 'text-jo-accent-ink' : 'text-jo-text')}>
            {title}
          </strong>
          {message && <span className="jo-type-caption truncate text-jo-muted">{message}</span>}
        </div>
        {action && (
          <Button
            size="S"
            variant={filledAction ? 'filled' : 'gray'}
            tone={filledAction ? 'accent' : 'neutral'}
            loading={action.loading}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        )}
      </div></div></div>
    </div>
  )
}

/**
 * Bande globale posée par le layout de l'app connectée (bannière de connexion) : `Screen` et `ParallaxScreen` la
 * lisent et la placent tout en haut. Elle l'emporte sur la `banner` propre à l'écran. Les écrans immersifs (duel,
 * matchmaking) la posent eux-mêmes en haut de l'écran (`ReconnectCountdown` n'existe plus, 2026-11-14).
 */
export const BANNER_EXIT_MS = 800

/** La bande du dernier écran affiché : le suivant la reprend telle quelle. */
let bannerOnScreen = false

/**
 * Garde la bannière montée le temps de sa sortie : quand `banner` devient vide, la dernière bande reste affichée
 * `BANNER_EXIT_MS` en jouant le mouvement inverse de l'apparition (elle remonte, la barre du haut et le contenu
 * remontent avec elle), puis disparaît. Mouvement réduit : disparition immédiate. `Screen` et `ParallaxScreen` s'en servent.
 */
export function useBannerPresence(banner: ReactNode): ReactNode {
  const present = Boolean(banner)
  // Déjà à l'écran quand cet écran est monté : on a changé de page, la bande ne rejoue pas son arrivée.
  const [still, setStill] = useState(() => bannerOnScreen)
  useLayoutEffect(() => {
    bannerOnScreen = present
    if (!present) setStill(false)
  }, [present])
  // Dernière bande présente, lue seulement dans les effets. On ne réagit qu'au passage de présente à absente : `banner`
  // est souvent un nouvel élément à chaque rendu, et le recopier dans un état relançait le rendu sans fin (2026-11-16).
  const last = useRef<ReactNode>(null)
  const [leaving, setLeaving] = useState<ReactNode>(null)
  useEffect(() => {
    if (banner) last.current = banner
  })
  // Avant l'affichage : la bande sortante reste à l'écran, sans image vide entre les deux.
  useLayoutEffect(() => {
    if (present) {
      setLeaving(null)
      return
    }
    const node = last.current
    last.current = null
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setLeaving(node)
    const timer = window.setTimeout(() => setLeaving(null), BANNER_EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [present])
  const shown = present ? banner : leaving
  if (!shown) return null
  return <div className={present ? cn('flex-none', still && 'jo-banner-still') : 'jo-banner-leaving pointer-events-none flex-none'}>{shown}</div>
}

export const GlobalBannerContext = createContext<ReactNode>(null)

export const useGlobalBanner = () => useContext(GlobalBannerContext)
