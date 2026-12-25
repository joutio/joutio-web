import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DialogHost } from '@/shared/dialog-host'
import { useConfirmUnfollow } from './use-confirm-unfollow'

const ask = (onConfirm: () => void) => {
  render(<DialogHost />)
  const { result } = renderHook(useConfirmUnfollow)
  act(() => result.current('Léa', onConfirm))
}
const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))

describe('useConfirmUnfollow', () => {
  afterEach(cleanup)

  it('unfollows once confirmed and closes at once', async () => {
    const unfollow = vi.fn()
    ask(unfollow)

    await press('Ne plus suivre')

    expect(unfollow).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('keeps following on cancel', async () => {
    const unfollow = vi.fn()
    ask(unfollow)

    await press('Annuler')

    expect(unfollow).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})
