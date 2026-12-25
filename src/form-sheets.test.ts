import { expect, test } from 'vitest'

// `design/specs/components/formulaires.md` § FormScreen : un formulaire a son écran, jamais une feuille.
const sources = import.meta.glob<string>(['./features/**/*.tsx', '!./features/dev/**'], { query: '?raw', import: 'default', eager: true })

test('no form lives in a sheet', () => {
  const offenders = Object.entries(sources)
    .filter(([, code]) => /<MobileSheet\b/.test(code) && /<(Field|CodeInput)\b|\buseForm\b/.test(code))
    .map(([file]) => file)
  expect(Object.keys(sources).length).toBeGreaterThan(0)
  expect(offenders).toEqual([])
})
