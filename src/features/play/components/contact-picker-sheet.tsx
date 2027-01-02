import { contentOfPages } from '@joutio/client/core'
import { useSocialScreen, type PlayerCard, type PlayerRowItem, type SocialTab } from '@joutio/client/player'
import { UsersThreeIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { feedFooterProps } from '@/shared/paging'
import { EmptyState, FeedFooter, MobileSheet, PlayerRow, Segmented, SheetDeferred, Skeleton } from '@/ui'

function ContactCard({ row, last, loading, disabled, onClick }: { row: PlayerRowItem; last: boolean; loading: boolean; disabled: boolean; onClick: () => void }) {
  const src = usePlayerAvatar(row.player)
  return <PlayerRow name={row.player.pseudonym} premium={row.player.premium} src={src} chevron loading={loading} disabled={disabled} onClick={onClick} last={last} />
}

function ContactSkeletons() {
  return (
    <div className="grid gap-2">
      <Skeleton shape="row" />
      <Skeleton shape="row" />
      <Skeleton shape="row" />
    </div>
  )
}

/** Mes abonnements ou abonnés (écran Social), montés seulement quand l'étape est ouverte. */
function PlayerList({ tab, sendingTo, onChallenge }: { tab: SocialTab; sendingTo?: string; onChallenge: (row: PlayerRowItem) => void }) {
  const t = useT()
  const list = useSocialScreen(tab, { sort: 'RECENT' })
  const rows = contentOfPages(list.data?.pages, (page) => page.players)
  if (list.isPending) return <ContactSkeletons />
  if (rows.length === 0) return <EmptyState icon={UsersThreeIcon} title={t('play.noPlayerTitle')} description={t('play.noPlayerText')} />
  return (
    <>
      <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {rows.map((row, index) => (
          <ContactCard key={row.player.playerId} row={row} loading={sendingTo === row.player.playerId} disabled={sendingTo !== undefined} last={index === rows.length - 1} onClick={() => onChallenge(row)} />
        ))}
      </div>
      <FeedFooter {...feedFooterProps(list, (page) => page.players)} endLabel={t('play.playersEnd')} />
    </>
  )
}

export type ContactPickerSheetProps = {
  open: boolean
  onClose: () => void
  subtitle?: string
  /** Contact dont le défi part : sa ligne charge, les autres sont désactivées. */
  sendingTo?: string
  onPick: (player: PlayerCard) => void
}

/** « Qui veux-tu défier ? » : abonnements et abonnés, partagée par la feuille de duel et l'onglet Envoyés des Défis. */
export function ContactPickerSheet({ open, onClose, subtitle, sendingTo, onPick }: ContactPickerSheetProps) {
  const t = useT()
  const [contacts, setContacts] = useState<SocialTab>('FOLLOWING')
  return (
    <MobileSheet open={open} onClose={onClose} title={t('play.playerTitle')} subtitle={subtitle} tall>
      <div className="grid gap-3">
        <div className="sticky top-0 z-10 grid gap-2 bg-jo-surface pb-1">
          <Segmented
            label={t('play.contacts')}
            options={[
              { value: 'FOLLOWING', label: t('play.following') },
              { value: 'FOLLOWERS', label: t('play.followers') },
            ]}
            value={contacts}
            onChange={setContacts}
          />
        </div>
        {open && (
          <SheetDeferred fallback={<ContactSkeletons />}>
            <PlayerList tab={contacts} sendingTo={sendingTo} onChallenge={({ player }) => onPick(player)} />
          </SheetDeferred>
        )}
      </div>
    </MobileSheet>
  )
}
