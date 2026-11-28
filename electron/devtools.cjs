const fs = require('node:fs/promises')
const path = require('node:path')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const run = promisify(execFile)
const { constants } = require('node:fs')
const ignored = new Set(['.git', 'node_modules', 'dist', 'release', 'build', '.next', '.cache', 'coverage', 'vendor', '.venv'])
const privateName = name => /^\.env(?:\.|$)|^(?:\.npmrc|\.pypirc|id_rsa|id_ed25519|gateway-key\.bin|mcp-credentials\.bin|workspace\.json)$|\.(?:pem|key|p12|pfx|keystore)$/i.test(name)
function relative(value = '') {
  if (typeof value !== 'string' || value.length > 4096 || /[\0:]/.test(value) || path.isAbsolute(value) || value.split(/[\\/]/).some(part => part === '..' || ignored.has(part.toLowerCase()) || privateName(part))) throw new Error('Choose a regular project file. Private files and generated folders are excluded.')
  return value
}
async function location(directory, value = '') {
  const root = await fs.realpath(directory)
  let current = root
  for (const part of relative(value).split(/[\\/]/).filter(Boolean)) {
    current = path.join(current, part)
    if ((await fs.lstat(current)).isSymbolicLink()) throw new Error('Symbolic links are excluded from project inspection.')
  }
  const file = await fs.realpath(path.resolve(root, relative(value)))
  if (file !== root && !file.startsWith(root + path.sep)) throw new Error('This path leaves the project folder.')
  return { root, file }
}
async function listFiles(directory, value = '') {
  const { root, file } = await location(directory, value)
  const entries = await fs.readdir(file, { withFileTypes: true })
  const visible = entries.filter(entry => !entry.isSymbolicLink() && !ignored.has(entry.name.toLowerCase()) && !privateName(entry.name) && (entry.isDirectory() || entry.isFile()))
  visible.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name))
  return { path: path.relative(root, file), entries: visible.slice(0, 500).map(entry => ({ name: entry.name, path: path.relative(root, path.join(file, entry.name)), directory: entry.isDirectory() })), truncated: visible.length > 500 }
}
async function readFile(directory, value) {
  const { file } = await location(directory, value)
  if (!(await fs.lstat(file)).isFile()) throw new Error('Preview supports regular text files only.')
  const handle = await fs.open(file, constants.O_RDONLY | (constants.O_NOFOLLOW || 0))
  try {
    const info = await handle.stat()
    if (!info.isFile() || info.size > 256_000) throw new Error('Preview supports regular text files up to 256 KB.')
    const buffer = Buffer.alloc(256_001)
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0)
    if (bytesRead > 256_000 || buffer.subarray(0, bytesRead).includes(0)) throw new Error('This file is binary or too large for text preview.')
    return { path: value, text: buffer.subarray(0, bytesRead).toString('utf8') }
  } finally { await handle.close() }
}
async function searchFiles(directory, query) {
  if (typeof query !== 'string' || !query.trim() || query.length > 200) throw new Error('Enter search text between 1 and 200 characters.')
  const queue = [''], results = [], needle = query.toLowerCase(), started = Date.now()
  let scanned = 0, folders = 0, bytes = 0, truncated = false
  while (queue.length) {
    const folder = queue.shift()
    if (++folders > 1000 || Date.now() - started > 4000) return { results, scanned, truncated: true }
    let listing
    try { listing = await listFiles(directory, folder) } catch { truncated = true; continue }
    truncated ||= listing.truncated
    for (const entry of listing.entries) {
      if (Date.now() - started > 4000 || scanned >= 1000 || results.length >= 100 || bytes >= 8_000_000 || queue.length >= 1000) return { results, scanned, truncated: true }
      if (entry.directory) { queue.push(entry.path); continue }
      scanned++
      let content
      try { content = (await readFile(directory, entry.path)).text } catch { continue }
      bytes += Buffer.byteLength(content)
      const lines = content.split('\n')
      for (let index = 0; index < lines.length; index++) if (lines[index].toLowerCase().includes(needle)) {
        results.push({ path: entry.path, line: index + 1, text: lines[index].slice(0, 400) })
        if (results.length >= 100) return { results, scanned, truncated: true }
      }
    }
  }
  return { results, scanned, truncated }
}
async function git(directory, args) {
  try { return (await run('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-C', directory, ...args], { timeout: 10_000, maxBuffer: 2_000_000, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat' } })).stdout }
  catch (error) { throw new Error(error.code === 'ENOENT' ? 'Install Git to inspect this repository.' : 'Git could not inspect this project. It may not be a repository, or its output exceeds the 2 MB limit.') }
}
async function gitStatus(directory) {
  const root = await fs.realpath(directory)
  if (await fs.realpath((await git(root, ['rev-parse', '--show-toplevel'])).trim()) !== root) throw new Error('Open the repository root to inspect Git without exposing parent folders.')
  const raw = await git(root, ['status', '--porcelain=v1', '-z', '--branch', '--untracked-files=normal'])
  const parts = raw.split('\0'), branch = parts.shift().replace(/^## /, ''), files = []
  for (let index = 0; index < parts.length; index++) {
    if (!parts[index]) continue
    const status = parts[index].slice(0, 2), file = parts[index].slice(3)
    const original = /[RC]/.test(status) ? parts[++index] : null
    try { relative(file); if (original) relative(original); files.push({ path: file, status }) } catch { /* Private/generated paths are not shown. */ }
  }
  return { branch, files: files.slice(0, 500), truncated: files.length > 500 }
}
async function gitDiff(directory, value, staged = false) {
  const status = await gitStatus(directory)
  relative(value)
  if (!status.files.some(file => file.path === value)) throw new Error('Select a changed file from Git status.')
  if (status.files.find(file => file.path === value).status === '??') return { text: (await readFile(directory, value)).text, untracked: true }
  return { text: await git(directory, ['diff', '--no-ext-diff', '--no-textconv', '--no-color', ...(staged ? ['--cached'] : []), '--', `:(literal)${value}`]) }
}
function savedEntry(input) {
  if (!input || typeof input.id !== 'string' || !/^[\w-]{1,80}$/.test(input.id) || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 100 || typeof input.text !== 'string' || !input.text.trim() || input.text.length > 16_000 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(input.title + input.text)) throw new Error('Give this item a title (100 characters) and text (up to 16 KB).')
  return { id: input.id, title: input.title.trim(), text: input.text.trim() }
}
function conversationMarkdown(title, messages) {
  return `# ${title.replace(/[\r\n]/g, ' ')}\n\nExported from Just Develop it. Tool results and private reasoning are omitted.\n\n` + messages.filter(message => ['user', 'assistant'].includes(message.type)).map(message => {
    const text = message.type === 'user' ? message.metadata?.ciqDisplayText || message.text || '' : (message.content || []).filter(part => part.type === 'text').map(part => part.text || '').join('\n')
    return text ? `## ${message.type === 'user' ? 'You' : 'Assistant'}\n\n${text}\n\n` : ''
  }).join('')
}
module.exports = { listFiles, readFile, searchFiles, gitStatus, gitDiff, savedEntry, conversationMarkdown }
