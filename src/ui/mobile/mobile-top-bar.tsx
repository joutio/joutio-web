import { CaretLeftIcon } from '@phosphor-icons/react'
import { Children, Fragment, isValidElement, type ReactNode } from 'react'
import { useT } from '@/lib/i18n'
import { cn } from '../lib/cn'
import { Button } from '../primitives/button'
import { IconButton } from '../primitives/icon-button'

/**
 * Hauteur contractuelle : 64 px sur **toutes** les plateformes (standard Android, jeton `size.topBar`,
 * `navigation.md` § MobileTopBar). Stricte sur `inline`, `modal` et `media` ; plancher sur `large`, seule
 * variante à porter un sous-titre sur plusieurs lignes.
 */
const BAR = 'h-[var(--jo-size-top-bar)]'
/**
 * Comportement Material (CenterAlignedTopAppBar) : chaque côté réserve des **slots de largeur fixe** —
 * un bouton-icône, 8 px entre deux — et le titre est centré sur la barre, pas sur la place qui reste.
 * Les deux côtés prennent donc la largeur du plus large des deux : aucune mesure à l'exécution.
 */
const SIDE_SLOT = 44
const SIDE_GAP = 8
const slotWidth = (slots: number) => (slots === 0 ? 0 : slots * SIDE_SLOT + (slots - 1) * SIDE_GAP)

/** Compte les actions d'un côté (fragments aplatis) : chacune occupe un slot. */
function slotCount(node: ReactNode): number {
  return Children.toArray(node).reduce<number>((count, child) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) return count + slotCount(child.props.children)
    return count + 1
  }, 0)
}

/** Actions à droite : 8 px entre deux boutons-icônes, 12 px du bord, sur toutes les barres (simples comme pastilles). */
type Common = { glass?: boolean; className?: string }

type LargeBar = Common & { variant?: 'large'; title: string; subtitle?: string; left?: ReactNode; right?: ReactNode }

/**
 * Écran poussé : titre centré sur la barre, retour en icône seule dans son slot, actions à droite.
 * `subtitle` : contexte de la page (sujet, adversaire) sous le titre, jamais concaténé au titre. Plusieurs lignes
 * séparées par `\n` (Défis : défis envoyés, puis salons ouverts), chacune tronquée seule.
 * `back` nomme la page précédente par son type (« Sujet », « Profil ») : nom accessible du retour, jamais
 * affiché — Material n'a pas de retour texte.
 */
type InlineBar = Common & { variant: 'inline'; title?: string; subtitle?: string; back?: string; onBack?: () => void; left?: ReactNode; right?: ReactNode }

/** Saisie plein écran : Annuler et Confirmer, jamais tronqués ; le titre cède la place, ellipse. */
type ModalBar = Common & {
  variant: 'modal'
  title: string
  cancel?: string
  confirm?: string
  confirmDisabled?: boolean
  confirmLoading?: boolean
  onCancel?: () => void
  onConfirm?: () => void
}

/** Sur une image : boutons en pastille, sans fond de barre — `glass` sans effet. */
type MediaBar = Common & { variant: 'media'; onBack?: () => void; right?: ReactNode }

export type MobileTopBarProps = LargeBar | InlineBar | ModalBar | MediaBar

export function MobileTopBar(props: MobileTopBarProps) {
  const t = useT()
  const glass = props.glass && 'bg-jo-glass backdrop-blur-xl'

  if (props.variant === 'media') {
    return (
      <header className={cn('flex items-center justify-between px-3', BAR, props.className)}>
        <IconButton icon={CaretLeftIcon} label={t('topic.back')} media className="rtl:[&>svg]:rotate-180" onClick={props.onBack} />
        {props.right && <div className="flex gap-2">{props.right}</div>}
      </header>
    )
  }

  if (props.variant === 'modal') {
    const { title, cancel = t('topic.cancel'), confirm = t('ds.keyboardDone'), confirmDisabled, confirmLoading, onCancel, onConfirm } = props
    return (
      <header className={cn(BAR, 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 pr-3 pl-2', glass, props.className)}>
        <Button variant="plain" size="M" className="justify-self-start font-normal" onClick={onCancel}>
          {cancel}
        </Button>
        <h1 className="jo-type-headline mx-auto max-w-[200px] min-w-0 truncate text-center">{title}</h1>
        <Button
          variant="plain"
          size="M"
          className="justify-self-end font-semibold"
          loading={confirmLoading}
          disabled={confirmDisabled}
          onClick={onConfirm}
        >
          {confirm}
        </Button>
      </header>
    )
  }

  if (props.variant === 'inline') {
    const { title, subtitle, back, onBack, left, right } = props
    const gutter = Math.max(slotWidth(back ? 1 : slotCount(left)), slotWidth(slotCount(right)))
    return (
      <header
        className={cn(BAR, 'grid items-center pr-3 pl-2', glass, props.className)}
        style={{ gridTemplateColumns: `${gutter}px minmax(0,1fr) ${gutter}px`, columnGap: gutter ? SIDE_GAP : 0 }}
      >
        <div className="flex min-w-0 justify-start">
          {back ? (
            <IconButton
              icon={CaretLeftIcon}
              label={t('ds.backTo', { back })}
              className="rtl:[&>svg]:rotate-180"
              onClick={onBack}
            />
          ) : (
            left
          )}
        </div>
        <div className="grid min-w-0 text-center">
          {title && <h1 className="jo-type-headline truncate">{title}</h1>}
          {subtitle && <p className="jo-type-caption truncate text-jo-muted">{subtitle}</p>}
        </div>
        <div className="flex min-w-0 justify-end gap-2">{right}</div>
      </header>
    )
  }

  const { title, subtitle, left, right } = props
  return (
    <header className={cn('flex min-h-[var(--jo-size-top-bar)] items-center gap-2 py-1 pr-3 pl-4', glass, props.className)}>
      {left}
      <div className="grid min-w-0 flex-1">
        <h1 className="jo-type-large-title truncate">{title}</h1>
        {subtitle?.split('\n').map((line) => (
          <p key={line} className="jo-type-callout truncate text-jo-muted">
            {line}
          </p>
        ))}
      </div>
      {right && <div className="flex flex-none items-center gap-2">{right}</div>}
    </header>
  )
}
