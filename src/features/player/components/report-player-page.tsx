import { usePlayerScreen } from '@joutio/client/player'
import { useParams } from 'react-router-dom'
import { useBlockPlayer, useConfirmBlock } from '@/features/block'
import { ReportPlayerScreen } from '@/features/result'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'

/** Signaler un joueur depuis sa fiche : un écran, puis le blocage proposé s'il n'est pas déjà bloqué. */
export function ReportPlayerPage() {
  const { userId: playerId = '' } = useParams()
  const t = useT()
  const back = useBack(ROUTES.player(playerId))
  const data = usePlayerScreen(playerId).data
  const name = data?.player.pseudonym ?? t('player.title')
  const block = useBlockPlayer({ playerId, pseudonym: data?.player.pseudonym ?? '' })
  const confirmBlock = useConfirmBlock()
  return (
    <ReportPlayerScreen
      back={t('player.title')}
      onClose={back}
      playerId={playerId}
      name={name}
      subtitle={t('player.reportSubtitle')}
      onBlock={data && !data.blocked ? () => confirmBlock(name, () => block.block(true)) : undefined}
    />
  )
}
