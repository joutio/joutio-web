import { COLLECTION_PREVIEW, filteredCollection } from '@joutio/client/player'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, ListRow, SectionHeader, Skeleton } from '@/ui'
import type { useCollection } from '../hooks/use-collection'
import { ArticleList } from './article-list'

/** Onglet Coffre (`profil.md` § 2) : les derniers articles gagnés, puis les plus proches de l'être. */
export function CollectionTab({ collection: { screen, articles, openArticle } }: { collection: ReturnType<typeof useCollection> }) {
  const t = useT()
  const navigate = useNavigate()
  if (screen.isPending)
    return (
      <div className="grid gap-2 px-4 pt-1 pb-8" aria-label={t('common.loading')}>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} shape="row" />
        ))}
      </div>
    )
  if (screen.isError)
    return (
      <EmptyState
        icon={WarningCircleIcon}
        title={t('collection.error')}
        description={errorText(screen.error)}
        action={
          <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
            {t('common.retry')}
          </Button>
        }
      />
    )
  return (
    <div className="grid gap-3 px-4 pt-1 pb-8">
      <SectionHeader
        title={t('collection.rewards')}
        action={
          articles.length > COLLECTION_PREVIEW ? (
            <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.myCollection)}>
              {t('home.seeAll')}
            </Button>
          ) : undefined
        }
      />
      <ArticleList articles={filteredCollection(articles).slice(0, COLLECTION_PREVIEW)} onOpen={openArticle} />
      {articles.length > COLLECTION_PREVIEW && (
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          <ListRow label={t('home.seeAll')} last onClick={() => void navigate(ROUTES.myCollection)} />
        </div>
      )}
    </div>
  )
}
