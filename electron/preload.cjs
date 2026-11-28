const { contextBridge, ipcRenderer } = require('electron')

const commands = new Set([
  'state', 'workspace.guard', 'project.open', 'project.select', 'project.close', 'memory.save',
  'project.discover', 'project.import', 'project.importFolders', 'project.pin', 'project.reveal',
  'key.connect', 'key.disconnect', 'models.refresh', 'settings.save',
  'updates.check', 'updates.download', 'updates.install', 'updates.skip', 'updates.settings',
  'session.create', 'session.select', 'session.messages', 'session.prompt',
  'session.interrupt', 'session.model', 'session.rename', 'session.archive',
  'mcp.list', 'mcp.add', 'mcp.toggle', 'mcp.remove', 'mcp.auth', 'mcp.authStatus', 'mcp.authComplete',
  'mcp.preview', 'mcp.import', 'mcp.edit', 'mcp.check',
  'permission.list', 'permission.reply', 'form.list', 'form.reply', 'form.cancel',
  'external.open', 'engine.info',
  'engine.restart', 'diagnostics',
  'shell.run', 'shell.output', 'shell.stop', 'session.agent',
  'files.list', 'files.read', 'files.search', 'git.status', 'git.diff',
  'library.save', 'library.remove', 'session.export',
])
contextBridge.exposeInMainWorld('ciq', {
  invoke(command, payload = {}) {
    if (!commands.has(command)) return Promise.reject(new Error('Unsupported action'))
    return ipcRenderer.invoke('ciq:action', command, payload)
  },
  onEvent(callback) {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('ciq:event', listener)
    return () => ipcRenderer.removeListener('ciq:event', listener)
  },
})
