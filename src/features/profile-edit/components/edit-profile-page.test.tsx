import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useOutletContext } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AvatarDraft } from '@/features/settings'
import { EditProfilePage } from './edit-profile-page'

// Pseudonyme antérieur aux règles (commence par un chiffre) : il ne doit pas bloquer l'enregistrement du reste.
const me = { pseudonym: '4me', bio: '', country: null, bannerUrl: null, avatar: null }

const wear = vi.hoisted(() => vi.fn())

vi.mock('@joutio/client/player', async (original) => {
  const command = () => ({ mutateAsync: vi.fn() })
  return {
    ...(await original<typeof import('@joutio/client/player')>()),
    useProfileEditScreen: () => ({ data: me }),
    useUpdatePseudonym: command,
    useUpdateBio: command,
    useClearBio: command,
    useUpdateCountry: command,
    useClearCountry: command,
    useUpdateBanner: command,
    useClearBanner: command,
    useWearAvatar: () => ({ mutateAsync: wear }),
  }
})
vi.mock('@joutio/client/account', () => ({ useSessionScreen: () => ({ data: undefined }) }))
vi.mock('@/features/settings', () => ({
  BASE_AVATAR: { style: 'BASE', traits: {} },
  usePseudonymCheck: (value: string, current: string | undefined) => (value.trim() === current ? { state: 'unchanged' } : { state: 'available' }),
  useProfileSaveError: () => () => undefined,
  pseudonymError: () => undefined,
  pseudonymHint: () => '',
}))
vi.mock('@/shared/avatar', () => ({ usePlayerAvatar: () => undefined }))
vi.mock('@/lib/i18n', () => ({ useT: () => (key: string) => key, useLanguageStore: () => 'fr' }))

const micah = { style: 'MICAH', traits: {} } as const

function PickMicah() {
  const { onValidate } = useOutletContext<AvatarDraft>()
  return <button onClick={() => onValidate(micah)}>micah</button>
}

function renderPage() {
  const router = createMemoryRouter([{ path: '/me', element: <p>Profil</p> }, { path: '/me/edit', element: <EditProfilePage />, children: [{ path: 'avatar', element: <PickMicah /> }] }], { initialEntries: ['/me/edit'] })
  render(<RouterProvider router={router} />)
  return { router, save: () => screen.getByRole('button', { name: 'settings.save' }), bio: () => screen.getByLabelText('settings.bio') }
}

describe('EditProfilePage', () => {
  afterEach(cleanup)

  it('enables Save as soon as a field changes, and disables it back at the saved value', async () => {
    const { save, bio } = renderPage()
    expect(save()).toHaveProperty('disabled', true)

    await act(async () => fireEvent.change(bio(), { target: { value: 'Passionné d’histoire' } }))
    expect(save()).toHaveProperty('disabled', false)

    await act(async () => fireEvent.change(bio(), { target: { value: '' } }))
    expect(save()).toHaveProperty('disabled', true)
  })

  it('keeps the draft while the avatar is picked, and saves it with the rest', async () => {
    const { router, save, bio } = renderPage()
    await act(async () => fireEvent.change(bio(), { target: { value: 'Duelliste' } }))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'editProfile.editAvatar' })))
    expect(router.state.location.pathname).toBe('/me/edit/avatar')

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'micah' })))
    expect(wear).not.toHaveBeenCalled()
    await act(() => router.navigate('/me/edit'))
    expect(bio()).toHaveProperty('value', 'Duelliste')

    await act(async () => fireEvent.click(save()))
    expect(wear).toHaveBeenCalledWith({ body: micah })
  })
})
