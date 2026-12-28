import { useNewTopic } from '@joutio/client/workshop'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDialogStore } from '@/shared/dialog'
import { NewTopicLayout } from './new-topic-layout'
import { NewTopicPage } from './new-topic-page'
import { NewTopicNamePage } from './topic-form-pages'

const create = vi.hoisted(() => vi.fn(async () => ({ topicId: 't1' })))

vi.mock('@joutio/client/workshop', async (original) => ({
  ...(await original<typeof import('@joutio/client/workshop')>()),
  useCreateTopic: () => ({ mutateAsync: create }),
}))
vi.mock('../hooks/use-workshop', () => ({
  useWorkshopCommand: () => ({
    pending: false,
    leave: (work: () => Promise<unknown>, then: () => void) => work().then(then),
  }),
  useSameNameTopic: () => undefined,
}))
vi.mock('@/lib/i18n', () => ({ useT: () => (key: string) => key, useLanguageStore: () => 'fr', tierKey: () => '' }))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('IntersectionObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

const open = () => {
  const router = createMemoryRouter(
    [
      {
        element: <NewTopicLayout />,
        children: [
          { path: '/me/topics/new', element: <NewTopicPage /> },
          { path: '/me/topics/new/name', element: <NewTopicNamePage /> },
        ],
      },
      { path: '/me/topics/:topicId', element: <p>enregistré</p> },
      { path: '/', element: <p>accueil</p> },
    ],
    { initialEntries: ['/me/topics/new'] },
  )
  render(<RouterProvider router={router} />)
  return router
}

const typeName = async (router: ReturnType<typeof open>) => {
  await act(async () => router.navigate('/me/topics/new/name'))
  await act(async () => fireEvent.change(screen.getByLabelText('workshop.nameFr'), { target: { value: 'Volcans' } }))
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'settings.save' })))
}

describe('nouveau sujet', () => {
  beforeEach(() => {
    useNewTopic.getState().reset()
    useDialogStore.getState().close()
    create.mockClear()
  })
  afterEach(cleanup)

  it('n’envoie rien avant l’enregistrement, qui emporte toute la saisie', async () => {
    const router = open()
    await typeName(router)
    expect(create).not.toHaveBeenCalled()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'workshop.saveDraft' })))

    expect(create).toHaveBeenCalledWith({ body: expect.objectContaining({ names: { fr: 'Volcans' }, questions: [], members: [] }) })
    expect(router.state.location.pathname).toBe('/me/topics/t1')
    expect(useDialogStore.getState().current).toBeNull()
  })

  it('demande confirmation avant de quitter une saisie', async () => {
    const router = open()
    await typeName(router)

    await act(async () => router.navigate('/'))

    expect(useDialogStore.getState().current?.title).toBe('workshop.discardTitle')
    expect(router.state.location.pathname).not.toBe('/')
  })

  it('se quitte sans rien demander tant qu’il est vide', async () => {
    const router = open()

    await act(async () => router.navigate('/'))

    expect(useDialogStore.getState().current).toBeNull()
    expect(router.state.location.pathname).toBe('/')
  })
})
