import { describe, expect, it } from 'vitest'
import { dockSnap } from './dock-snap'

describe('dockSnap', () => {
  it('settles a short header either way, never in between', () => {
    expect(dockSnap(30, 90)).toBe(0)
    expect(dockSnap(60, 90)).toBe(90)
  })
  it('only acts just before the dock point of a tall header', () => {
    expect(dockSnap(300, 500)).toBeNull()
    expect(dockSnap(430, 500)).toBe(404)
    expect(dockSnap(470, 500)).toBe(500)
  })
  it('leaves rest, dock and beyond alone', () => {
    for (const y of [-40, 0, 90, 200]) expect(dockSnap(y, 90)).toBeNull()
  })
})
