import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import { themes, themeID } from '../src/themes.ts'
const require = createRequire(import.meta.url)
const { THEME_IDS } = require('../electron/appearance.cjs')

test('seven theme definitions match native validation and have readable preview text', () => {
  assert.deepEqual(themes.map(theme => theme.id), THEME_IDS)
  assert.equal(new Set(THEME_IDS).size, 7)
  assert.equal(themeID('unexpected'), 'graphite')
  const luminance = hex => {
    const rgb = hex.match(/[a-f0-9]{2}/gi).map(value => parseInt(value, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722
  }
  const contrast = (one, two) => { const a = luminance(one), b = luminance(two); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) }
  for (const theme of themes) {
    assert.equal(themeID(theme.id), theme.id)
    assert.ok(contrast(theme.ink, theme.background) >= 4.5, theme.name)
    assert.ok(contrast(theme.ink, theme.sidebar) >= 4.5, `${theme.name} sidebar`)
  }
})

test('all themes supply semantic tokens instead of hardcoded component backgrounds', async () => {
  const css = await fs.readFile(new URL('../src/styles.css', import.meta.url), 'utf8')
  for (const theme of themes.filter(theme => theme.id !== 'graphite')) assert.ok(css.includes(`[data-theme='${theme.id}']`))
  assert.match(css, /prefers-reduced-motion/)
  assert.match(css, /\.composer \{[^}]*background: var\(--surface\)/)
  assert.match(css, /\.modal \{[^}]*background: var\(--surface\)/)
})
