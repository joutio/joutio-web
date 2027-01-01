import { describe, expect, it } from 'vitest'
import drawn from '../../../public/brand/world-map.svg?raw'
import { MAP_LAND } from './map-land'
import { foundLatitude, PIN_LATITUDES, PIN_SLOTS, pickSpot, pickSpots } from './map-spots'

/** Les anneaux du tracé dessiné, en coordonnées 1000 × 500. */
const rings = drawn
  .match(/ d="([^"]+)"/)![1]!
  .split('Z')
  .filter(Boolean)
  .map((ring) => ring.slice(1).split('L').map((point) => point.split(' ').map(Number) as [number, number]))

function onLand(lon: number, lat: number) {
  const x = ((lon + 180) / 360) * 1000
  const y = ((90 - lat) / 180) * 500
  let inside = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]!
      const [xj, yj] = ring[j]!
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
    }
  }
  return inside
}

describe('places des épingles de la carte', () => {
  it('chaque point généré est sur la terre de la carte dessinée', () => {
    expect(MAP_LAND.length).toBeGreaterThan(500)
    expect(MAP_LAND.filter(([lon, lat]) => !onLand(lon, lat))).toEqual([])
  })

  it('tire à terre, entre la barre du haut et les actions du bas, sans empiler', () => {
    for (let draw = 0; draw < 50; draw++) {
      const spots = pickSpots(PIN_SLOTS)
      for (const spot of spots) {
        expect(onLand(spot.lon, spot.lat)).toBe(true)
        expect(spot.lat).toBeGreaterThanOrEqual(PIN_LATITUDES.min)
        expect(spot.lat).toBeLessThanOrEqual(PIN_LATITUDES.max)
      }
      expect(new Set(spots.map((spot) => `${spot.lon},${spot.lat}`)).size).toBe(PIN_SLOTS)
    }
  })

  it("ramène un pays trop au nord ou trop au sud entre la barre du haut et la carte de l'adversaire", () => {
    expect([12.4, 46.6, 64.5, -34.6].map(foundLatitude)).toEqual([12.4, 20, 20, -15])
  })

  it('suit le hasard fourni', () => {
    expect(pickSpot([], () => 0)).not.toEqual(pickSpot([], () => 0.99))
  })
})
