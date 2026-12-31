import type { CosmeticSummary } from '@joutio/client/player'
import { ArticleRow } from '@/ui'
import { ArticleVisual } from './article-visual'

/** Les articles du Coffre, dans l'onglet du profil et sur sa page. */
export function ArticleList({ articles, onOpen }: { articles: readonly CosmeticSummary[]; onOpen: (article: CosmeticSummary) => void }) {
  return (
    <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
      {articles.map((article, index) => (
        <ArticleRow
          key={article.code}
          visual={<ArticleVisual article={article} />}
          title={article.title}
          sub={article.kind}
          locked={!article.usable}
          onOpen={() => onOpen(article)}
          last={index === articles.length - 1}
        />
      ))}
    </div>
  )
}
