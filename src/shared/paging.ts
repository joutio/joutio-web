import type { SearchResponse } from '@joutio/client/core'
import type { FeedFooterState } from '@/ui'

type Paged<S> = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  fetchNextPage: () => unknown
  data?: { pages: S[] }
}

/** Ce que `FeedFooter` lit d'une liste paginée de `@joutio/client` ; `pageOf` est celui de `contentOfPages`. */
export function feedFooterProps<S>(
  query: Paged<S>,
  pageOf: (screen: S) => Pick<SearchResponse<unknown>, 'pageNumber' | 'pageSize' | 'totalElements'>,
): { state: FeedFooterState; pages: number; remaining: number; onLoadMore: () => void; onRetry: () => void } {
  const state: FeedFooterState = query.isFetchNextPageError ? 'error' : query.isFetchingNextPage ? 'loading' : query.hasNextPage ? 'more' : 'end'
  const more = () => void query.fetchNextPage()
  const last = query.data?.pages.at(-1)
  return { state, pages: query.data?.pages.length ?? 0, remaining: last === undefined ? 0 : remainingAfter(pageOf(last)), onLoadMore: more, onRetry: more }
}

/** Ce qui suit la dernière page lue : compté depuis son rang, les premières pages pouvant avoir quitté la mémoire. */
function remainingAfter({ pageNumber, pageSize, totalElements }: Pick<SearchResponse<unknown>, 'pageNumber' | 'pageSize' | 'totalElements'>) {
  return Math.max(0, totalElements - (pageNumber + 1) * pageSize)
}
