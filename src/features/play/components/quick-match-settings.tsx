import { useQuickMatch } from '@joutio/client/home'
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { Button, LiveDot } from '@/ui'

const Live = () => <LiveDot />

/** Collé sous la barre de Jouer, à la même place dans tous ses états : ma présence dit son état et ouvre sa page. */
export function QuickMatchControls({ loading }: { loading: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const visible = useQuickMatch()?.visible ?? false
  const state = t(visible ? 'quickMatch.visible' : 'quickMatch.hidden')
  const icon = loading ? EyeIcon : visible ? Live : EyeSlashIcon
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-2 px-4 py-2">
      <Button
        size="M"
        variant="gray"
        tone="neutral"
        className="justify-self-start"
        icon={icon}
        disabled={loading}
        aria-label={loading ? undefined : t('quickMatch.presenceA11y', { state })}
        onClick={() => void navigate(ROUTES.quickMatchPresence)}
      >
        {loading ? t('quickMatch.presence') : state}
      </Button>
    </div>
  )
}
