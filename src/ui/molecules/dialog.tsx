import type { Icon } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useState } from 'react'
import { firstFocusable, trapTab } from '../lib/focus'
import { cn } from '../lib/cn'
import { Button, type ButtonProps } from '../atoms/button'

const TONES = {
  neutral: 'bg-jo-raised text-jo-text',
  accent: 'bg-jo-warm text-jo-accent-ink',
  danger: 'bg-jo-wrong/16 text-jo-wrong',
}

export type DialogAction = Pick<ButtonProps, 'variant' | 'tone'> & {
  label: string
  /**
   * Une confirmation ne rend rien : le dialog se ferme et l'attente se montre sur le contrôle d'origine. Sans contrôle
   * d'origine (menu, sortie d'écran), rendre la promesse : le bouton charge jusqu'à sa résolution.
   */
  onClick?: () => unknown
}

export type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  message?: string
  icon?: Icon
  tone?: keyof typeof TONES
  actions: DialogAction[]
}

/** Confirmation rendue dans l'écran du téléphone (absolute), sans portail global. */
export function Dialog({ open, onClose, title, message, icon: IconComponent, tone = 'neutral', actions }: DialogProps) {
  const titleId = useId()
  const messageId = useId()
  const panel = useRef<HTMLElement>(null)
  const [pendingAction, setPendingAction] = useState<string | null>(null)
  const busy = useRef(false)

  // Une action en cours : ni Échap, ni le voile, ni une autre action.
  const dismiss = () => {
    if (!busy.current) onClose()
  }
  const choose = async (label: string, onClick: DialogAction['onClick']) => {
    if (busy.current) return
    const result = onClick?.()
    if (!(result instanceof Promise)) return
    busy.current = true
    setPendingAction(label)
    try {
      await result
      // Le bouton garde son chargement pendant la fermeture : l'attente n'est levée qu'à la réouverture.
      onClose()
    } catch {
      /* L'appelant annonce le refus ; le dialog reste, pour réessayer. */
      busy.current = false
      setPendingAction(null)
    }
  }

  useEffect(() => {
    if (!open) return
    busy.current = false
    setPendingAction(null)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !busy.current) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  // L'action principale prend le focus ; à la fermeture, il revient à l'élément qui a ouvert le dialog.
  // Ne dépend que de `open` : `onClose` change à chaque rendu chez l'appelant.
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    firstFocusable(panel.current)?.focus()
    return () => opener?.focus()
  }, [open])

  if (!open) return null

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center px-4">
      <div aria-hidden onClick={dismiss} className="absolute inset-0 bg-jo-scrim" />
      <section
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        onKeyDown={trapTab}
        className="relative grid w-full max-w-[360px] justify-items-center gap-2 rounded-jo-xl bg-jo-surface px-4 pt-6 pb-4 text-center text-jo-text shadow-jo"
      >
        {IconComponent && (
          <span className={cn('mb-1 grid size-14 place-items-center rounded-jo-md', TONES[tone])}>
            <IconComponent size={28} weight="fill" aria-hidden />
          </span>
        )}
        <h2 id={titleId} className="jo-type-title-2 text-balance">{title}</h2>
        {message && <p id={messageId} className="jo-type-body text-pretty text-jo-muted">{message}</p>}
        <div className="mt-3 grid w-full gap-2">
          {actions.map(({ label, variant = 'gray', tone: actionTone = variant === 'filled' ? 'accent' : 'neutral', onClick }) => (
            <Button
              key={label}
              full
              variant={variant}
              tone={actionTone}
              size={variant === 'plain' ? 'M' : 'L'}
              loading={pendingAction === label}
              disabled={pendingAction !== null}
              onClick={() => void choose(label, onClick)}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>
    </div>
  )
}
