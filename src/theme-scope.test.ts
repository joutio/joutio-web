import { expect, test } from 'vitest'

// `design/specs/foundations.md` § Thème : tous les écrans suivent la préférence de l'utilisateur, aucun sous-arbre ne la force.
const sources = import.meta.glob<string>(['./**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })

test('no subtree forces a theme', () => {
  const offenders = Object.entries(sources)
    .filter(([, code]) => /data-jo-theme=|dataset\.joTheme\s*=\s*['"]/.test(code))
    .map(([file]) => file)
  expect(Object.keys(sources).length).toBeGreaterThan(0)
  expect(offenders).toEqual([])
})
