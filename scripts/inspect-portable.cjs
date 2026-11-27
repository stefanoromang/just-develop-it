const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const asar = require('@electron/asar')
const { NtExecutable, NtExecutableResource } = require('resedit')

const directory = process.argv[2]
const platform = process.argv[3]
assert.ok(directory && ['linux', 'windows'].includes(platform), 'Usage: node scripts/inspect-portable.cjs <unpacked-directory> <linux|windows> [portable.exe]')
const archive = path.join(directory, 'resources', 'app.asar')
const manifest = JSON.parse(asar.extractFile(archive, 'package.json').toString())
assert.equal(manifest.productName, 'CollectivIQ Just Develop it')
const engineName = `@opencode/cli-${platform}-x64-baseline`
const engine = path.join(`${archive}.unpacked`, 'node_modules', engineName, 'bin', platform === 'linux' ? 'opencode' : 'opencode.exe')
assert.ok(fs.statSync(engine).size > 1_000_000, 'Matching native engine must be bundled')
const nativePackages = path.join(`${archive}.unpacked`, 'node_modules', '@opencode')
for (const name of fs.readdirSync(nativePackages)) {
  if (name !== 'cli') assert.ok(name.startsWith(`cli-${platform}-`), `Foreign engine must not be bundled: ${name}`)
}
assert.equal(fs.existsSync(path.join(nativePackages, 'cli', 'bin')), false, 'Duplicate CLI executable must not be bundled')
const logo = asar.extractFile(archive, 'dist/brand/ciq-for-developers.jpeg')
assert.ok(logo.length > 10_000)
assert.ok(asar.extractFile(archive, 'THIRD-PARTY-NOTICES.md').length)
const preload = asar.extractFile(archive, 'electron/preload.cjs').toString()
assert.doesNotMatch(preload, /free\.enable|provider\.connect/)
const manifests = []
function inspectPE(file) {
  const bytes = fs.readFileSync(file)
  assert.equal(bytes.toString('ascii', 0, 2), 'MZ')
  const image = NtExecutable.from(bytes)
  const resource = NtExecutableResource.from(image)
  const xml = resource.entries.filter(entry => entry.type === 24).map(entry => Buffer.from(entry.bin).toString('utf8')).join('\n')
  assert.match(xml, /requestedExecutionLevel[^>]*level=["']asInvoker["']/)
  assert.doesNotMatch(xml, /level=["'](?:requireAdministrator|highestAvailable)["']/)
  manifests.push(path.basename(file))
}
if (platform === 'windows') {
  inspectPE(path.join(directory, 'CollectivIQ Just Develop it.exe'))
  if (process.argv[4]) inspectPE(process.argv[4])
} else {
  const executable = path.join(directory, 'ciq-developer-terminal')
  assert.equal(fs.readFileSync(executable).subarray(0, 4).toString('hex'), '7f454c46')
  assert.ok(fs.statSync(executable).mode & 0o111)
}
console.log(JSON.stringify({ product: manifest.productName, version: manifest.version, platform, engine: engineName, logoBundled: true, privilegeManifests: manifests, runtimeVerified: false, limitation: 'Static package inspection on macOS; native launch is not established.' }, null, 2))
