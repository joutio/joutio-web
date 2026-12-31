import { UserCircleIcon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useResultScreen, type ResultScreen } from '@joutio/client/game'
import { cosmeticLookOf, nextStreakMilestone } from '@joutio/client/player'
import { titleLabel, type MasteryTier } from '@joutio/client/topics'
import { ArticleVisual, badgeUnlockOf, useOpenAvatarEditor } from '@/features/profile'
import { useShare } from '@/features/share'
import { formatNumber, useWearTitle } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { BadgeUnlock, CosmeticUnlock, RankPromotion, StreakUnlock, TitleUnlock, tokens, UnlockSequence, type TierCode } from '@/ui'
import { unlocksOf, type Unlock } from '../lib/unlocks'

const ORDER = Object.keys(tokens.tier) as TierCode[]

/** Récompenses d'un duel : une page poussée sur le résultat, qui reste monté (route enfant, comme les signalements). */
export function ResultRewardsPage() {
  const { gameId = '' } = useParams()
  const { data } = useResultScreen(gameId)
  const back = useBack(ROUTES.result(gameId))
  if (!data || data.outcome === 'IN_PROGRESS') return null
  return (
    <div className="absolute inset-0 z-30">
      <Rewards data={data} onClose={back} />
    </div>
  )
}

function Rewards({ data, onClose }: { data: ResultScreen; onClose: () => void }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const shareLink = useShare()
  const openAvatarEditor = useOpenAvatarEditor()
  const navigate = useNavigate()
  const wear = useWearTitle()
  const [wornTier, setWornTier] = useState<MasteryTier | null>(null)
  const [step, setStep] = useState(0)
  const { topic, me, mastery } = data
  const myName = me.player.pseudonym
  const myAvatar = usePlayerAvatar(me.player)
  const unlocks = unlocksOf(data)
  const index = Math.min(step, unlocks.length - 1)
  const current = unlocks[index]
  const share = () => {
    const text =
      current?.kind === 'streak'
        ? t('result.shareStreak', { days: current.days })
        : current?.kind === 'rank'
          ? t('result.shareRank', { tier: tokens.tier[current.tier].label })
          : current?.kind === 'badge'
            ? t('result.shareBadge', { badge: badgeUnlockOf(current.badge, t, language).name })
            : current?.kind === 'cosmetic'
              ? t('result.shareCosmetic', { cosmetic: cosmeticLookOf(current.cosmetic, t).title })
              : t('result.shareTitle', { topic: topic.name })
    // Lien universel du sujet (`partage.md` § 4).
    shareLink({ kind: 'topic', id: topic.topicId, title: t('profile.share'), text })
  }
  const slideOf = (unlock: Unlock): ReactNode => {
    if (unlock.kind === 'streak') return <StreakUnlock days={unlock.days} nextRule={nextStreakMilestone(unlock.days) === 7 ? t('result.streakMicah') : undefined} />
    if (unlock.kind === 'rank') {
      const next = ORDER[ORDER.indexOf(unlock.tier) + 1]
      return (
        <RankPromotion
          from={unlock.from}
          tier={unlock.tier}
          next={next}
          name={myName}
          src={myAvatar}
          text={t('result.rankText')}
          nextRule={next ? t('result.rankNext', { elo: formatNumber(tokens.tier[next].minElo, language) }) : undefined}
        />
      )
    }
    if (unlock.kind === 'badge') {
      const shown = badgeUnlockOf(unlock.badge, t, language)
      return <BadgeUnlock tier={unlock.badge.tier} badge={shown.name} family={shown.family} icon={shown.icon} text={shown.text} next={shown.next} nextRule={shown.nextRule} />
    }
    if (unlock.kind === 'cosmetic') {
      const article = cosmeticLookOf(unlock.cosmetic, t)
      return (
        <CosmeticUnlock
          kind={article.type}
          announcement={article.announcement}
          visual={<ArticleVisual article={article} size="hero" />}
          title={article.title}
          text={article.use}
          action={
            article.emote
              ? { label: t('collection.see'), onClick: () => void navigate(ROUTES.myCollection) }
              : { label: t('collection.try'), icon: UserCircleIcon, onClick: () => void openAvatarEditor(article.avatarTrait?.trait) }
          }
        />
      )
    }
    // Le dernier palier atteint est celui de la maîtrise : son suivant et l'XP qui y mène viennent du serveur.
    const reached = mastery?.tier === unlock.tier
    const next = reached ? (mastery?.nextTier ?? undefined) : undefined
    return (
      <TitleUnlock
        tier={unlock.tier}
        title={titleLabel({ tier: unlock.tier, topicName: topic.name, custom: unlock.title }, language)}
        topic={topic.name}
        text={t('result.titleText')}
        next={next}
        nextRule={next && mastery ? t('result.titleNext', { xp: formatNumber(mastery.xp + mastery.remainingXp, language) }) : undefined}
        worn={wornTier === unlock.tier}
        wearing={wear.wearing?.topicId === topic.topicId && wear.wearing.tier === unlock.tier}
        onWear={() => wear.mutate({ topicId: topic.topicId, tier: unlock.tier }, { onSuccess: () => setWornTier(unlock.tier) })}
      />
    )
  }
  if (!current) return null
  return (
    <UnlockSequence
      step={index}
      slides={unlocks.map(slideOf)}
      onStepChange={setStep}
      onContinue={() => (index === unlocks.length - 1 ? onClose() : setStep(index + 1))}
      onBack={onClose}
      onShare={share}
    />
  )
}
