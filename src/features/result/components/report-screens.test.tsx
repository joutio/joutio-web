import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReportPlayerScreen } from './report-screens'

vi.mock('@joutio/client/player', async (original) => {
  const { useState } = await import('react')
  // `useReportPlayer` : la commande réussit tout de suite.
  const useReportPlayer = () => {
    const [isSuccess, setSuccess] = useState(false)
    return { isPending: false, isSuccess, mutate: () => setSuccess(true) }
  }
  return { ...(await original<typeof import('@joutio/client/player')>()), useReportPlayer }
})
vi.mock('@/lib/i18n', () => ({ useT: () => (key: string) => key, useLanguageStore: () => 'fr' }))
vi.mock('@/shared/toast', () => ({ toast: { error: vi.fn() } }))

async function sendReport(onBlock?: () => void) {
  const onClose = vi.fn()
  render(<ReportPlayerScreen back="Joueur" onClose={onClose} playerId="u2" name="Léa" subtitle="" onBlock={onBlock} />)
  await act(async () => fireEvent.click(screen.getByText('report.player.SPAM')))
  const send = screen.getByRole('button', { name: 'report.send' })
  await waitFor(() => expect(send).toHaveProperty('disabled', false))
  await act(async () => fireEvent.click(send))
  await waitFor(() => expect(screen.queryAllByText('report.sent').length).toBeGreaterThan(0))
  return onClose
}

describe('ReportPlayerScreen', () => {
  afterEach(cleanup)

  it('offers to block the player once the report is sent', async () => {
    const onBlock = vi.fn()
    const onClose = await sendReport(onBlock)
    expect(screen.getByText('report.thanksBlock')).toBeTruthy()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'report.block' })))
    expect(onClose).toHaveBeenCalled()
    expect(onBlock).toHaveBeenCalled()
  })

  it('only offers to close when blocking is not available', async () => {
    await sendReport()
    expect(screen.getByText('report.playerThanks')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'report.block' })).toBeNull()
  })
})