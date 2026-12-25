import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TopicNamePage } from './topic-form-pages'

const topic = { names: { fr: 'Rois de France' }, descriptions: {}, titles: {}, tiers: [] }

vi.mock('@joutio/client/workshop', async (original) => ({
  ...(await original<typeof import('@joutio/client/workshop')>()),
  useWorkshopTopicScreen: () => ({ data: topic }),
  useUpdateTopicName: () => ({ mutateAsync: vi.fn() }),
}))
vi.mock('../hooks/use-workshop', () => ({ useWorkshopCommand: () => ({ pending: false, leave: vi.fn() }), useSameNameTopic: () => undefined }))
vi.mock('@/lib/i18n', () => ({ useT: () => (key: string) => key, useLanguageStore: () => 'fr', tierKey: () => '' }))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

describe('TopicNamePage', () => {
  afterEach(cleanup)

  it('names the language of each field, keeps both drafts and saves once from the bottom bar', async () => {
    const router = createMemoryRouter([{ path: '/me/topics/:topicId/name', element: <TopicNamePage /> }], { initialEntries: ['/me/topics/t/name'] })
    render(<RouterProvider router={router} />)

    // Les deux pages restent montées : la saisie d'une langue ne se perd pas en passant à l'autre.
    await act(async () => fireEvent.change(screen.getByLabelText('workshop.nameFr'), { target: { value: 'Reines de France' } }))
    await act(async () => fireEvent.click(screen.getByRole('tab', { name: 'English' })))
    await act(async () => fireEvent.change(screen.getByLabelText('workshop.nameEn'), { target: { value: 'Queens of France' } }))

    expect(screen.getByLabelText('workshop.nameFr')).toHaveProperty('value', 'Reines de France')
    expect(screen.getAllByRole('button', { name: 'settings.save' })).toHaveLength(1)
  })
})
