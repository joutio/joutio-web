import type { Chat } from '@joutio/client/chat'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatScreen } from './chat-screen'

const send = vi.hoisted(() => vi.fn())
const read = vi.hoisted(() => vi.fn())

vi.mock('@joutio/client/chat', async (original) => ({
  ...(await original<typeof import('@joutio/client/chat')>()),
  useSendMessage: () => ({ send, sending: false }),
  useReadChat: read,
}))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('IntersectionObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollIntoView = () => undefined

const chat = (patch: Partial<Chat> = {}): Chat => ({
  status: 'OPEN',
  unread: 1,
  messages: [{ messageId: 'm1', authorId: 'p2', emote: 'CLAP_EMOTE', quickReply: null, sentAt: '2026-12-31T10:00:00Z' }],
  emotes: ['CLAP_EMOTE'],
  quickReplies: ['WELL_PLAYED'],
  ...patch,
}) as Chat

const open = (value: Chat) =>
  render(<ChatScreen place={{ gameId: 'g1' }} chat={value} playerId="p1" names={{ me: 'Lina', opponent: 'Marc' }} recap="Miyazaki · victoire 5 à 3" back="Résultat" onBack={() => undefined} />)

describe('ChatScreen', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('names the author of an emote, sends a quick reply as is and marks the chat read', () => {
    const value = chat()
    open(value)
    expect(screen.getByText('Marc :', { exact: false })).toBeTruthy()
    expect(read).toHaveBeenCalledWith({ gameId: 'g1' }, value)
    fireEvent.click(screen.getAllByRole('button', { pressed: false })[0] as HTMLElement)
    expect(send.mock.calls[0]?.[0]).toEqual({ quickReply: 'WELL_PLAYED' })
  })

  it('keeps the thread and says why nothing can be sent', () => {
    open(chat({ status: 'REPLY_AWAITED' }))
    expect(screen.getByRole('status').textContent).toContain('Marc')
    expect(screen.queryByRole('button', { name: 'Envoyer une emote' })).toBeNull()
  })
})
