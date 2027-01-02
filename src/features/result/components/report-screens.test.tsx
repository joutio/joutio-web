import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReportPlayerScreen, ReportQuestionScreen } from './report-screens'

vi.mock('@joutio/client/player', async (original) => {
  const { useState } = await import('react')
  // `useReportPlayer` : la commande réussit tout de suite.
  const useReportPlayer = () => {
    const [isSuccess, setSuccess] = useState(false)
    return { isPending: false, isSuccess, mutate: () => setSuccess(true) }
  }
  return { ...(await original<typeof import('@joutio/client/player')>()), useReportPlayer }
})
vi.mock('@joutio/client/workshop', async (original) => ({ ...(await original<typeof import('@joutio/client/workshop')>()), useReportQuestion: () => ({ isPending: false, isSuccess: false, mutate: vi.fn() }) }))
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

describe('ReportQuestionScreen', () => {
  afterEach(cleanup)
  const open = (image?: string) =>
    render(<ReportQuestionScreen onClose={vi.fn()} onSent={vi.fn()} questionId="q1" gameId="g1" subtitle="" question={{ text: 'Qui a fondé Rome ?', image, answer: 'Romulus' }} />)

  it('shows the question, and only asks about its image when it has one', () => {
    open()
    expect(screen.getByText('Qui a fondé Rome ?')).toBeTruthy()
    expect(screen.queryByText('report.question.IMAGE_RIGHTS')).toBeNull()
    cleanup()
    open('/rome.jpg')
    expect(screen.getByText('report.question.IMAGE_RIGHTS')).toBeTruthy()
  })

  it('asks for what helps when a single reason is chosen', async () => {
    open()
    expect(screen.getByText('report.details')).toBeTruthy()
    await act(async () => fireEvent.click(screen.getByText('report.question.ANSWERS')))
    expect(screen.getByText('report.question.ANSWERS.ask')).toBeTruthy()
    await act(async () => fireEvent.click(screen.getByText('report.question.QUESTION')))
    expect(screen.getByText('report.details')).toBeTruthy()
  })
})
