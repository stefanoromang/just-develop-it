import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'

test('Windows installers and portable launch stay at user privilege level', async () => {
  const { build } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(build.nsis.perMachine, false)
  assert.equal(build.nsis.allowElevation, false)
  assert.equal(build.win.requestedExecutionLevel, 'asInvoker')
  assert.equal(build.portable.requestExecutionLevel, 'user')
  assert.notEqual(build.nsis.artifactName, build.portable.artifactName)
  assert.match(build.nsis.artifactName, /setup\.exe$/)
  assert.match(build.portable.artifactName, /portable\.exe$/)
  const { scripts } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.match(scripts['package:win:portable'], /--win portable --x64/)
})

test('free app usage is explicit while required distribution notices remain bundled', async () => {
  const terms = await fs.readFile(new URL('../LICENSE', import.meta.url), 'utf8')
  assert.match(terms, /run the application at no charge for personal or/)
  assert.match(terms, /prior written/)
  assert.match(terms, /personal backup/)
  const { build } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.ok(build.files.includes('THIRD-PARTY-NOTICES.md'))
  assert.ok(build.files.includes('assets/licenses/**'))
})

test('packages exclude foreign operating-system engines and the duplicate CLI executable', async () => {
  const { build } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.ok(build.files.includes('!node_modules/@opencode/cli/bin/**'))
  for (const [target, foreign] of [['mac', ['linux', 'windows']], ['win', ['darwin', 'linux']], ['linux', ['darwin', 'windows']]]) {
    for (const pattern of build.files) assert.ok(build[target].files.includes(pattern), `${target} must retain the app allowlist`)
    for (const os of foreign) assert.ok(build[target].files.includes(`!node_modules/@opencode/cli-${os}*/**`))
  }
})

test('product rename keeps data and application identity while branding all downloads', async () => {
  const manifest = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(manifest.productName, 'CollectivIQ Just Develop it')
  assert.equal(manifest.build.productName, manifest.productName)
  assert.equal(manifest.build.appId, 'ai.collectiviq.developer-terminal')
  for (const target of ['mac', 'linux', 'portable', 'nsis']) assert.match(manifest.build[target].artifactName, /^CollectivIQ-Just-Develop-it-/)
  const main = await fs.readFile(new URL('../electron/main.cjs', import.meta.url), 'utf8')
  assert.match(main, /app\.setName\('CollectivIQ Just Develop it'\)/)
  assert.match(main, /path\.join\(app\.getPath\('appData'\), 'CIQ Developer Terminal'\)/)
})

test('Linux download is extractable without a root package manager', async () => {
  const { build } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.deepEqual(build.linux.target, ['tar.gz'])
  assert.equal(build.linux.executableName, 'ciq-developer-terminal')
  const installer = await fs.readFile(new URL('../scripts/install-user.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(installer, /Exec=.*--no-sandbox/)
  const main = await fs.readFile(new URL('../electron/main.cjs', import.meta.url), 'utf8')
  assert.doesNotMatch(main, /app\.disableSandbox\s*\(/)
  assert.doesNotMatch(main, /sandbox:\s*false/)
  assert.equal(installer.includes('sudo '), false)
})

test('every release requires both Mac architectures, Windows user packages, Ubuntu and Debian checks', async () => {
  const workflow = await fs.readFile(new URL('../.github/workflows/build.yml', import.meta.url), 'utf8')
  assert.match(workflow, /pull_request:/)
  for (const runner of ['macos-latest', 'macos-15-intel', 'windows-2022', 'ubuntu-22.04', 'ubuntu-24.04']) assert.ok(workflow.includes(runner), `Missing ${runner}`)
  assert.match(workflow, /version: \['12', '13'\]/)
  assert.match(workflow, /needs: \[package, debian, ubuntu\]/)
  for (const artifact of ['mac-arm64.zip', 'mac-x64.zip', 'windows-x64-setup.exe', 'windows-x64-portable.exe', 'linux-x64.tar.gz']) assert.ok(workflow.includes(artifact))
  assert.match(workflow, /\/currentuser/)
  assert.match(workflow, /tests\/workflow-smoke\.cjs/)
  assert.match(workflow, /scripts\/inspect-portable\.cjs release\/win-unpacked windows/)
  assert.match(workflow, /scripts\/inspect-portable\.cjs release\/linux-unpacked linux/)
})
