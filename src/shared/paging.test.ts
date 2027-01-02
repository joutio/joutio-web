import { describe, expect, it, vi } from 'vitest'
import { feedFooterProps } from './paging'

const page = (pageNumber: number, totalElements = 45) => ({ items: { pageNumber, pageSize: 20, totalElements } })
const query = (pages: ReturnType<typeof page>[] | undefined, over = {}) => ({
  hasNextPage: true,
  isFetchingNextPage: false,
  isFetchNextPageError: false,
  fetchNextPage: vi.fn(),
  data: pages && { pages },
  ...over,
})
const pageOf = (screen: ReturnType<typeof page>) => screen.items

describe('feedFooterProps', () => {
  it('counts what follows the last page read', () => {
    expect(feedFooterProps(query([page(0)]), pageOf)).toMatchObject({ state: 'more', pages: 1, remaining: 25 })
    expect(feedFooterProps(query([page(0), page(1)]), pageOf).remaining).toBe(5)
  })

  it('still counts from the rank of the last page when the first ones have left the memory', () => {
    expect(feedFooterProps(query([page(1)]), pageOf).remaining).toBe(5)
  })

  it('has nothing left on the last page, nor before the first one', () => {
    expect(feedFooterProps(query([page(2)], { hasNextPage: false }), pageOf)).toMatchObject({ state: 'end', remaining: 0 })
    expect(feedFooterProps(query(undefined), pageOf).remaining).toBe(0)
  })

  it('tells the failure of the next page before anything else', () => {
    expect(feedFooterProps(query([page(0)], { isFetchNextPageError: true }), pageOf).state).toBe('error')
  })
})
