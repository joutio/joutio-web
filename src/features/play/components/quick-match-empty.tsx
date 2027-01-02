import { contentOfPages } from '@joutio/client/core'
import { onlinePlayers, presenceDot, presenceSub, useSocialScreen, type PlayerCard, type PlayerRowItem } from '@joutio/client/player'
import { LinkIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { Button, PlayerRow, SectionHeader } from '@/ui'

/** Abonnements en ligne montrés quand personne n'est là : les premiers, Social a les autres. */
const FRIENDS = 3

function Friend({ item, last, onChallenge }: { item: PlayerRowItem; last: boolean; onChallenge: () => void }) {
  const t = useT()
  const { player } = item
  return (
    <PlayerRow
      name={player.pseudonym}
      premium={player.premium}
      src={usePlayerAvatar(player)}
      presence={presenceDot(item.presence)}
      sub={presenceSub(item, t)}
      cta={{ label: t('player.challenge'), onClick: onChallenge }}
      onClick={onChallenge}
      last={last}
    />
  )
}

/** Personne dans Jouer : de quoi en faire venir. Un ami n'a pas besoin de compte pour répondre, l'invitation passe avant le reste. */
export function QuickMatchEmpty({ onInvite, onChallenge }: { onInvite: () => void; onChallenge: (player: PlayerCard) => void }) {
  const t = useT()
  const friends = onlinePlayers(contentOfPages(useSocialScreen('FOLLOWING').data?.pages, (page) => page.players), FRIENDS)
  return (
    <div className="grid gap-4 px-4 pt-2 pb-6">
      <section className="grid gap-4 rounded-jo-lg bg-jo-surface p-4">
        <div className="grid gap-1">
          <h2 className="jo-type-title-2 m-0">{t('quickMatch.inviteTitle')}</h2>
          <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t('quickMatch.inviteText')}</p>
        </div>
        <Button full icon={LinkIcon} onClick={onInvite}>
          {t('quickMatch.invite')}
        </Button>
      </section>
      {friends.length > 0 && (
        <section className="grid gap-2 pt-2">
          <SectionHeader title={t('quickMatch.friends')} />
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            {friends.map((item, index) => (
              <Friend key={item.player.playerId} item={item} onChallenge={() => onChallenge(item.player)} last={index === friends.length - 1} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
