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
})
