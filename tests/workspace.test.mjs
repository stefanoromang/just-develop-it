import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { sortedProjects, searchProjects, draftKey } from '../src/workspace.ts'
const require = createRequire(import.meta.url)
const { Store } = require('../electron/core.cjs')
const projects = [
  { id: 'a', name: 'Alpha', directory: '/work/a', opened: 20, sessions: [{ id: 'one', title: 'Fix renderer crash' }, { id: 'old', title: 'Old', archived: true }] },
  { id: 'b', name: 'Beta', directory: '/code/server', opened: 10, pinned: true, sessions: [] },
  { id: 'c', name: 'Closed', directory: '/closed', closed: true, sessions: [] },
]

test('project search matches paths and conversation titles, filters unrelated projects and preserves order', () => {
  assert.deepEqual(sortedProjects(projects).map(project => project.id), ['b', 'a'])
  assert.deepEqual(projects.map(project => project.id), ['a', 'b', 'c'])
  assert.deepEqual(searchProjects(projects, 'renderer crash').map(result => result.project.id), ['a'])
  assert.deepEqual(searchProjects(projects, ' /code/ ').map(result => result.project.id), ['b'])
  assert.equal(searchProjects(projects, 'renderer', true).length, 0)
  assert.equal(searchProjects(projects, 'missing').length, 0)
  assert.equal(searchProjects(projects, 'Old').length, 0)
  assert.equal(searchProjects(projects, '', true)[0].sessions.length, 0)
  assert.notEqual(draftKey('a', 'one'), draftKey('a', 'two'))
  assert.notEqual(draftKey('a', 'one'), draftKey('b', 'one'))
  assert.notEqual(draftKey('a'), draftKey('a', 'one'))
})

test('selecting a missing project preserves the selected project and saved data', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ciq-project-selection-'))
  t.after(() => fs.rm(root, { recursive: true, force: true }))
  const store = await new Store(path.join(root, 'user'), { isEncryptionAvailable: () => false }).load()
  const one = path.join(root, 'one'), two = path.join(root, 'two')
  await fs.mkdir(one); await fs.mkdir(two)
  const a = await store.addProject(one), b = await store.addProject(two)
  a.memory = 'Keep these notes'; a.pinned = true
  await store.save()
  await fs.rmdir(one)
  await assert.rejects(store.selectProject(a.id), /missing or inaccessible/)
  assert.equal(store.state.activeProjectID, b.id)
  await fs.mkdir(one)
  await store.selectProject(a.id)
  const restored = await new Store(store.directory, { isEncryptionAvailable: () => false }).load()
  assert.equal(restored.state.activeProjectID, a.id)
  assert.equal(restored.project(a.id).pinned, true)
  assert.equal(restored.project(a.id).memory, 'Keep these notes')
})
