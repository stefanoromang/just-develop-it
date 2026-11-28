import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import { createHash } from 'node:crypto'
const require = createRequire(import.meta.url)
const { THEME_IDS, validateTheme } = require('../electron/appearance.cjs')

test('black is the only appearance and deleted theme controls cannot return', async () => {
  assert.deepEqual(THEME_IDS, ['black'])
  assert.equal(validateTheme('black'), 'black')
  const css = await fs.readFile(new URL('../src/styles.css', import.meta.url), 'utf8')
  const app = await fs.readFile(new URL('../src/App.tsx', import.meta.url), 'utf8')
  assert.match(css, /--bg: #000000/)
  assert.doesNotMatch(css, /data-theme=|color-scheme: light/)
  assert.doesNotMatch(app, /ThemePicker|Choose color style|appearance-link/)
  assert.match(css, /prefers-reduced-motion/)
})

test('the centered developer logo is a shipped image, not a remote reference', async () => {
  const file = new URL('../public/brand/just-develop-it.png', import.meta.url)
  const bytes = await fs.readFile(file)
  assert.ok(bytes.length > 10_000)
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG')
  const app = await fs.readFile(new URL('../src/App.tsx', import.meta.url), 'utf8')
  assert.match(app, /className="developer-logo" src="\.\/brand\/just-develop-it\.png"/)
  assert.match(createHash('sha256').update(bytes).digest('hex'), /^[a-f0-9]{64}$/)
  assert.equal(bytes.readUInt32BE(16), 1024)
  assert.equal(bytes.readUInt32BE(20), 1024)
  assert.deepEqual(bytes, await fs.readFile(new URL('../assets/icon.png', import.meta.url)))
  const source = await fs.readFile(new URL('../assets/just-develop-it-source.jpeg', import.meta.url))
  assert.ok(source.length > 100_000, 'Keep the supplied artwork with the self-contained project')
})
