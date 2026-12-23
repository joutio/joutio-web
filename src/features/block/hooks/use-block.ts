import { useBlockPlayer as useBlockCommand, useUnblockPlayer } from '@joutio/client/player'
import { ProhibitIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { toast } from '@/shared/toast'

/**
 * Bloquer (`block(true)`) ou débloquer (`block(false)`) un joueur (`block-player`, `unblock-player`) : la relation change
 * tout de suite, le serveur retire les suivis dans les deux sens ; l'issue s'annonce en toast.
 */
export function useBlockPlayer(player: { playerId: string; pseudonym: string }) {
  const t = useT()
  const blockCommand = useBlockCommand()
  const unblockCommand = useUnblockPlayer()
  return {
    isPending: blockCommand.isPending || unblockCommand.isPending,
    block: (block: boolean) =>
      (block ? blockCommand : unblockCommand).mutate(
        { path: { playerId: player.playerId } },
        {
          onSuccess: () => toast.success(t(block ? 'player.blockedToast' : 'player.unblockedToast', { name: player.pseudonym })),
          onError: () => toast.error(t(block ? 'player.blockError' : 'player.unblockError'), t('home.errorText')),
        },
      ),
  }
}

/** Confirmation avant de bloquer (`fiche-joueur.md` § 2) : `Dialog` destructif, effet symétrique rappelé. */
export function useConfirmBlock() {
  const t = useT()
  return (name: string, onConfirm: () => void) =>
    showDialog({
      sheet: true,
      tone: 'danger',
      icon: ProhibitIcon,
      title: t('player.blockTitle', { name }),
      message: t('player.blockText'),
      actions: [
        { label: t('player.block'), variant: 'tinted', tone: 'destructive', onClick: onConfirm },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })
}
