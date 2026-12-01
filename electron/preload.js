const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('chat', {
  send: (text) => ipcRenderer.invoke('chat:send', text),
  onEvent: (cb) => {
    const listener = (_evt, raw) => cb(JSON.parse(raw))
    ipcRenderer.on('chat:from-worker', listener)
    return () => ipcRenderer.removeListener('chat:from-worker', listener)
  }
})
