const { app, BrowserWindow } = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')
const assert = require('node:assert/strict')
const { mkdtempSync, rmSync } = require('node:fs')
const os = require('node:os')
const userData = mkdtempSync(path.join(os.tmpdir(), 'ciq-desktop-ui-'))
app.setPath('userData', userData)
app.once('will-quit', () => rmSync(userData, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }))
let window
// Xvfb has no physical GPU. Keep the sandbox enabled with software rendering.
if (process.platform === 'linux') app.disableHardwareAcceleration()
app.whenReady().then(async () => {
  await fs.mkdir(path.join(__dirname, '..', 'test-results'), { recursive: true })
  window = new BrowserWindow({ show: true, width: 1440, height: 960, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } })
  const errors = []
  window.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message) })
  await window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  await window.webContents.executeJavaScript('document.fonts.ready')
  const waitFor = async expression => {
    for (let n = 0; n < 80; n++) {
      if (await window.webContents.executeJavaScript(expression)) return
      await new Promise(resolve => setTimeout(resolve, 30))
    }
    throw new Error(`Timed out: ${expression}`)
  }
  await waitFor('Boolean(document.querySelector("h1"))')
  const screenshots = []
  for (const [width, height] of [[1440, 960], [1024, 800], [768, 1024], [390, 844]]) {
    window.setContentSize(width, height)
    await new Promise(resolve => setTimeout(resolve, 80))
    if (width < 900) await window.webContents.executeJavaScript(`document.querySelector('button[aria-label="Collapse sidebar"]')?.click()`)
    await new Promise(resolve => setTimeout(resolve, 80))
    const layout = await window.webContents.executeJavaScript(`(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, heading: document.querySelector('h1').innerText, fonts: document.fonts.check('12px Inter'), hasNode: typeof require !== 'undefined' }))()`)
    assert.equal(layout.scrollWidth, layout.width)
    assert.equal(layout.hasNode, false)
    assert.equal(layout.fonts, true)
    const target = path.join(__dirname, '..', 'test-results', `workspace-${width}.png`)
    await fs.writeFile(target, (await window.webContents.capturePage()).toPNG())
    screenshots.push(target)
  }
  window.setContentSize(1440, 960)
  await window.webContents.executeJavaScript(`document.querySelector('button[aria-label="Open sidebar"]')?.click()`)
  await window.webContents.executeJavaScript(`document.querySelector('[aria-label="Choose color style"]').click()`)
  await waitFor('document.querySelectorAll("dialog .theme-option").length === 7')
  const themeNames = ['Graphite', 'Pearl', 'Midnight', 'Ocean', 'Forest', 'Amber', 'Rose']
  for (const name of themeNames) {
    await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('dialog .theme-option')).find(button => button.querySelector('.theme-option-title').textContent === ${JSON.stringify(name)}).click()`)
    await waitFor(`document.documentElement.dataset.theme === ${JSON.stringify(name.toLowerCase())}`)
    assert.equal(await window.webContents.executeJavaScript('document.querySelectorAll("dialog .theme-option[aria-pressed=true]").length'), 1)
    await window.webContents.executeJavaScript(`document.querySelector('[aria-label="Close dialog"]').click()`)
    await window.webContents.executeJavaScript('Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {})))')
    const colors = await window.webContents.executeJavaScript(`(() => {
      const root = getComputedStyle(document.documentElement)
      const tokens = ['--bg','--sidebar','--surface','--text','--muted','--quiet','--accent','--on-accent']
      return Object.fromEntries(tokens.map(token => [token, root.getPropertyValue(token).trim()]))
    })()`)
    const light = hex => {
      if (hex.length === 4) hex = '#' + [...hex.slice(1)].map(char => char + char).join('')
      const rgb = hex.match(/[a-f0-9]{2}/gi).map(value => parseInt(value, 16)/255).map(value => value <= .04045 ? value/12.92 : ((value+.055)/1.055)**2.4)
      return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
    }
    const contrast = (a,b) => (Math.max(light(a),light(b))+.05)/(Math.min(light(a),light(b))+.05)
    for (const ink of ['--text','--muted','--quiet']) for (const surface of ['--bg','--surface','--sidebar']) assert.ok(contrast(colors[ink],colors[surface]) >= 4.5, `${name} ${ink} on ${surface}`)
    assert.ok(contrast(colors['--on-accent'],colors['--accent']) >= 4.5, `${name} primary button`)
    await fs.writeFile(path.join(__dirname, '..', 'test-results', `theme-${name.toLowerCase()}.png`), (await window.webContents.capturePage()).toPNG())
    await window.webContents.executeJavaScript(`document.querySelector('[aria-label="Choose color style"]').click()`)
    await waitFor('Boolean(document.querySelector("dialog .theme-option"))')
  }
  for (const [width,height] of [[768,1024],[390,844]]) {
    window.setContentSize(width,height)
    await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    assert.equal(await window.webContents.executeJavaScript('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth'), true)
  }
  window.setContentSize(1440,960)
  await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('dialog .theme-option')).find(button => button.textContent.includes('Graphite')).click()`)
  await window.webContents.executeJavaScript(`document.querySelector('[aria-label="Close dialog"]').click()`)
  for (const [label, heading] of [['MCP connections', 'MCP connections'], ['Project memory', 'Project memory'], ['CollectivIQ models', 'CollectivIQ models'], ['Settings', 'Settings']]) {
    await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.main-nav>button,.settings-link')).find(b => b.textContent.trim().startsWith(${JSON.stringify(label)}))?.click()`)
    await waitFor(`document.querySelector('h1')?.textContent === ${JSON.stringify(heading)}`)
    await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    await fs.writeFile(path.join(__dirname, '..', 'test-results', `${label.toLowerCase().replaceAll(' ', '-')}.png`), (await window.webContents.capturePage()).toPNG())
  }
  await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.main-nav button')).find(b => b.textContent.trim() === 'CollectivIQ models').click()`)
  await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Connect CollectivIQ').click()`)
  await waitFor('Boolean(document.querySelector("dialog[open]"))')
  await waitFor('Boolean(document.querySelector("dialog input[type=\\"password\\"]"))')
  const modal = await window.webContents.executeJavaScript(`({label: document.querySelector('dialog').getAttribute('aria-labelledby'), focusedInside: document.querySelector('dialog').contains(document.activeElement), title: document.querySelector('dialog h2').textContent, password: Boolean(document.querySelector('dialog input[type="password"]'))})`)
  assert.equal(modal.focusedInside, true)
  assert.equal(modal.password, true)
  assert.equal(modal.title, 'Connect CollectivIQ')
  assert.doesNotMatch(await window.webContents.executeJavaScript('document.body.textContent'), /Use free models|OpenCode Zen|Free models only|Use another provider|Add another provider/)
  await window.webContents.executeJavaScript(`(() => { const element = document.querySelector('dialog input[type="password"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(element, 'fixture-not-a-real-key'); element.dispatchEvent(new Event('input', { bubbles: true })) })()`)
  await window.webContents.executeJavaScript(`document.querySelector('dialog form').requestSubmit()`)
  await waitFor('Boolean(document.querySelector("dialog .inline-error"))')
  const layoutBeforeClose = await window.webContents.executeJavaScript(`document.querySelector('dialog').getBoundingClientRect().width`)
  await window.webContents.executeJavaScript(`document.querySelector('[aria-label="Show API key"]').click()`)
  assert.equal(await window.webContents.executeJavaScript(`Boolean(document.querySelector('dialog input[type="text"]'))`), true)
  await window.webContents.executeJavaScript(`document.querySelector('[aria-label="Hide API key"]').click()`)
  assert.equal(await window.webContents.executeJavaScript(`Boolean(document.querySelector('dialog input[type="password"]'))`), true)
  for (const [width, height] of [[768, 1024], [390, 844]]) {
    window.setContentSize(width, height)
    await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    assert.equal(await window.webContents.executeJavaScript('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth'), true)
  }
  assert.ok(layoutBeforeClose > 0)
  await fs.writeFile(path.join(__dirname, '..', 'test-results', 'onboarding.png'), (await window.webContents.capturePage()).toPNG())
  assert.deepEqual(errors, [])
  await window.webContents.executeJavaScript(`document.querySelector('button[aria-label="Close dialog"]').click()`)
  await window.webContents.executeJavaScript(`document.querySelector('.import-projects-button').click()`)
  await waitFor(`document.querySelector('dialog h2')?.textContent === 'Import your projects'`)
  for (const [width, height] of [[1440, 960], [768, 1024], [390, 844]]) {
    window.setContentSize(width, height)
    await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    assert.equal(await window.webContents.executeJavaScript('document.documentElement.scrollWidth <= innerWidth'), true)
    assert.equal(await window.webContents.executeJavaScript('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth'), true)
  }
  console.log(JSON.stringify({ success: true, screenshots, modal, consoleErrors: errors }, null, 2))
  app.quit()
}).catch(error => { console.error(error); process.exitCode = 1; app.exit(1) })
