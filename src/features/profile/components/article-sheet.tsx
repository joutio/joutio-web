import { acquisitionDay, type CosmeticSummary } from '@joutio/client/player'
import { showPremium } from '@/features/premium'
import { useLanguageStore, useT } from '@/lib/i18n'
import { Button, MobileSheet, ProgressBar, TierMedal } from '@/ui'
import { useOpenAvatarEditor } from '../hooks/use-open-avatar-editor'
import { iconOf } from '../lib/badges'
import { ArticleVisual } from './article-visual'

/** Le badge qui donne l'article : gagné, son jour ; sinon, ce qu'il faut faire et où en est le joueur. */
function Origin({ article }: { article: CosmeticSummary }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { badge, acquiredAt } = article
  if (!badge) return null
  return (
    <div className="grid gap-3 rounded-jo-md bg-jo-raised p-4">
      <div className="flex items-center gap-3">
        <TierMedal tier={badge.tier} icon={iconOf(badge.family)} size={40} state={acquiredAt ? 'earned' : 'locked'} />
        <span className="grid min-w-0 flex-1">
          <strong className="jo-type-callout font-semibold text-pretty">{acquiredAt ? t('collection.earnedOn', { date: acquisitionDay(acquiredAt, language) }) : badge.criterion}</strong>
          <span className="jo-type-caption truncate text-jo-muted">{badge.name}</span>
        </span>
        {!acquiredAt && <span className="jo-type-caption flex-none text-jo-muted tabular-nums">{badge.count}</span>}
      </div>
      {!acquiredAt && <ProgressBar onRaised value={badge.progress} ariaLabel={badge.criterion} />}
    </div>
  )
}

/** Un article du Coffre (`coffre.md` § 2) : à quoi il sert une fois utilisable, comment l'obtenir sinon. */
export function ArticleSheet({ article, open, onClose }: { article?: CosmeticSummary; open: boolean; onClose: () => void }) {
  const t = useT()
  const openAvatarEditor = useOpenAvatarEditor()
  if (!article) return null
  // Aucun badge ne le donne : Premium est la seule façon de l'avoir.
  const premiumOnly = !article.usable && !article.badge
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={article.title}
      subtitle={article.kind}
      footer={
        article.usable && !article.emote ? (
          <Button full onClick={() => void openAvatarEditor(article.avatarTrait?.trait)}>
            {t('collection.customize')}
          </Button>
        ) : premiumOnly ? (
          <Button
            full
            onClick={() => {
              onClose()
              showPremium()
            }}
          >
            {t('profile.discoverPremium')}
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-4 pt-3">
        <span className={`justify-self-center ${article.usable ? '' : 'opacity-50 grayscale'}`}>
          <ArticleVisual article={article} size="xxl" />
        </span>
        {article.usable && <p className="jo-type-body m-0 text-center text-pretty">{article.use}</p>}
        {article.premiumNote && <p className="jo-type-callout m-0 text-center text-pretty text-jo-muted">{article.premiumNote}</p>}
        <Origin article={article} />
      </div>
    </MobileSheet>
  )
}
