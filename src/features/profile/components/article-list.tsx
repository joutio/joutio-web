import { articleSubtitle, articleValue, type ArticleSummary } from '@joutio/client/player'
import { useLanguageStore, useT } from '@/lib/i18n'
import { ArticleRow } from '@/ui'
import { ArticleVisual } from './article-visual'

/** Les articles du Coffre, dans l'onglet du profil et sur sa page. */
export function ArticleList({ articles, onOpen }: { articles: readonly ArticleSummary[]; onOpen: (article: ArticleSummary) => void }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  return (
    <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
      {articles.map((article, index) => (
        <ArticleRow
          key={article.code}
          visual={<ArticleVisual article={article} />}
          title={article.title}
          sub={articleSubtitle(article, t)}
          value={articleValue(article, language)}
          locked={!article.usable}
          onOpen={() => onOpen(article)}
          last={index === articles.length - 1}
        />
      ))}
    </div>
  )
}
