import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
const require = createRequire(import.meta.url)
const tools = require('../electron/devtools.cjs')
test('project tools read and search text without exposing private paths, symlinks or binary files', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'jdi-tools-'))
  try {
    await fs.writeFile(path.join(root, 'hello.txt'), 'hello developer\nHELLO again')
    await fs.writeFile(path.join(root, '.env'), 'hello secret')
    await fs.writeFile(path.join(root, 'binary'), Buffer.from([0, 1]))
    await fs.symlink(os.homedir(), path.join(root, 'outside'), process.platform === 'win32' ? 'junction' : 'dir')
    assert.deepEqual((await tools.listFiles(root)).entries.map(item => item.name), ['binary', 'hello.txt'])
    assert.equal((await tools.searchFiles(root, 'hello')).results.length, 2)
    assert.equal((await tools.readFile(root, 'hello.txt')).text, 'hello developer\nHELLO again')
    for (const name of ['../outside', '.env', '.env:stream', 'outside/.zshrc']) await assert.rejects(tools.readFile(root, name))
    await assert.rejects(tools.readFile(root, 'binary'), /binary/)
    await assert.rejects(tools.searchFiles(root, ''))
  } finally { await fs.rm(root, { recursive: true, force: true }) }
})
test('Git inspection is read-only, handles untracked/staged changes and rejects parent repositories', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'jdi-git-'))
  const git = args => execFileSync('git', ['-C', root, ...args])
  try {
    git(['init']); await fs.writeFile(path.join(root, 'file.txt'), 'first\n'); git(['add', 'file.txt'])
    assert.ok((await tools.gitDiff(root, 'file.txt', true)).text.includes('+first'))
    await fs.writeFile(path.join(root, 'file.txt'), 'second\n')
    assert.ok((await tools.gitDiff(root, 'file.txt')).text.includes('+second'))
    await fs.writeFile(path.join(root, 'new.txt'), 'new')
    assert.equal((await tools.gitDiff(root, 'new.txt')).untracked, true)
    await fs.writeFile(path.join(root, '.env'), 'private')
    assert.equal((await tools.gitStatus(root)).files.some(file => file.path === '.env'), false)
    await fs.mkdir(path.join(root, 'child'))
    await assert.rejects(tools.gitStatus(path.join(root, 'child')), /repository root/)
    await assert.rejects(tools.gitDiff(root, '../file.txt'))
  } finally { await fs.rm(root, { recursive: true, force: true }) }
})
test('saved recipes/prompts validate input and exports omit tools, reasoning and injected project context', () => {
  assert.deepEqual(tools.savedEntry({ id: 'one', title: ' Test ', text: ' npm test ' }), { id: 'one', title: 'Test', text: 'npm test' })
  assert.throws(() => tools.savedEntry({ id: '../x', title: 'x', text: 'x' }))
  const result = tools.conversationMarkdown('Demo', [{ type: 'user', text: 'private context', metadata: { ciqDisplayText: 'hello' } }, { type: 'assistant', content: [{ type: 'text', text: 'world' }, { type: 'reasoning', text: 'private thought' }, { type: 'tool', text: 'private tool' }] }])
  assert.match(result, /hello/); assert.match(result, /world/); assert.doesNotMatch(result, /private context|private thought|private tool/)
})
