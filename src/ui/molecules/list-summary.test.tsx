import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ListSummary } from './list-summary'

describe('ListSummary', () => {
  it('affiche le total et ouvre le tri', () => {
    const onSort = vi.fn()
    render(<ListSummary count="42 parties" sort="Plus récentes" onSort={onSort} />)

    expect(screen.getByText('42 parties')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Plus récentes' }))
    expect(onSort).toHaveBeenCalledOnce()
  })
})
