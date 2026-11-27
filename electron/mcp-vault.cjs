const fs = require('node:fs/promises')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { serialTask } = require('./tasks.cjs')

async function atomicBytes(file, bytes) {
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 })
  const temp = `${file}.${randomUUID()}.tmp`
  try { await fs.writeFile(temp, bytes, { mode: 0o600 }); await fs.rename(temp, file) }
  finally { await fs.unlink(temp).catch(() => {}) }
}

class McpVault {
  constructor(file, storage, canEncrypt) {
    this.file = file
    this.storage = storage
    this.canEncrypt = canEncrypt
    this.saved = null
    this.session = new Map()
    this.update = serialTask(this.update.bind(this))
  }
  async read() {
    if (this.saved) return this.saved
    let bytes
    try { bytes = await fs.readFile(this.file) } catch (error) { if (error.code === 'ENOENT') return this.saved = {}; throw error }
    try {
      if (!this.canEncrypt()) throw new Error()
      const value = JSON.parse(this.storage.decryptString(bytes))
      if (value.version !== 1 || !value.servers || typeof value.servers !== 'object' || Array.isArray(value.servers) ||
        Object.entries(value.servers).some(([name, record]) => !/^[a-zA-Z0-9_-]{1,60}$/.test(name) || ['__proto__', 'constructor', 'prototype'].includes(name) || !record || typeof record !== 'object' || Array.isArray(record) || !Object.keys(record).length || Object.entries(record).some(([key, secret]) => !['apiKey', 'clientSecret'].includes(key) || typeof secret !== 'string' || !secret))) throw new Error()
      return this.saved = value.servers
    } catch { throw new Error('MCP credentials could not be unlocked. The existing vault has not been overwritten. Use session-only credentials or unlock OS secure storage.') }
  }
  async get(name) {
    if (this.session.has(name)) return this.session.get(name)
    const saved = await this.read()
    return Object.hasOwn(saved, name) ? saved[name] : null
  }
  async status(name) {
    if (this.session.has(name)) return this.session.get(name) ? 'session' : 'missing'
    try { return Object.hasOwn(await this.read(), name) ? 'saved' : 'missing' } catch { return 'unavailable' }
  }
  async update(name, record, remember, commit) {
    const previousSession = new Map(this.session)
    let previousSaved, previousBytes, changedDisk = false
    try {
      this.saved = null // Revalidate disk before every mutation; never overwrite a damaged vault.
      try { previousSaved = await this.read() } catch (error) { if (remember || !record) throw error }
      if (remember && !this.canEncrypt()) throw new Error('Secure OS credential storage is unavailable. Choose session-only storage instead.')
      if (previousSaved) {
        previousBytes = await fs.readFile(this.file).catch(error => { if (error.code === 'ENOENT') return null; throw error })
        const next = { ...previousSaved }
        if (remember && record) next[name] = record
        else delete next[name]
        if (remember || Object.hasOwn(previousSaved, name)) {
          if (Object.keys(next).length) await atomicBytes(this.file, this.storage.encryptString(JSON.stringify({ version: 1, servers: next })))
          else await fs.unlink(this.file).catch(error => { if (error.code !== 'ENOENT') throw error })
          changedDisk = true
        }
        this.saved = next
      }
      if (remember) this.session.delete(name)
      else this.session.set(name, record)
      await commit()
    } catch (error) {
      this.session = previousSession
      this.saved = previousSaved || null
      if (changedDisk) {
        try {
          if (previousBytes) await atomicBytes(this.file, previousBytes)
          else await fs.unlink(this.file).catch(failure => { if (failure.code !== 'ENOENT') throw failure })
        } catch { throw new Error('MCP settings could not be saved and credential rollback failed. The connector remains disconnected; check OS storage before reconnecting.') }
      }
      throw error
    }
  }
  values() { return [...Object.values(this.saved || {}), ...this.session.values()].filter(Boolean).flatMap(Object.values) }
}

module.exports = { McpVault }
