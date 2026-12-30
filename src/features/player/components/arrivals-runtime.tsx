import { useArrivalToasts, type PlayerCard } from '@joutio/client/player'
import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { useAppVisible } from '@/lib/visibility'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { toast, useToastStore } from '@/shared/toast'
import { Toast } from '@/ui'

function ArrivalToast({ player, onOpen }: { player: PlayerCard; onOpen: () => void }) {
  const t = useT()
  const name = player.pseudonym
  return <Toast title={t('presence.arrived', { name })} actor={{ name, src: usePlayerAvatar(player) }} onClick={onOpen} />
}

/** Un joueur suivi arrive en ligne (`toast.md`) : le toucher ouvre sa fiche, d'où le défier. Onglet au premier plan, hors duel. */
export function ArrivalsRuntime() {
  const navigate = useNavigate()
  const immersive = useToastStore((state) => state.suppressed > 0)
  const announce = useCallback(
    (player: PlayerCard) => {
      const id = `arrival:${player.playerId}`
      const open = () => {
        toast.dismiss(id)
        void navigate(ROUTES.player(player.playerId))
      }
      toast.show({ id, content: <ArrivalToast player={player} onOpen={open} /> })
    },
    [navigate],
  )
  useArrivalToasts(useAppVisible() && !immersive, announce)
  return null
}
