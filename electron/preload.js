const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('chat', {
  createRoom: () => ipcRenderer.invoke('chat:create-room'),
  joinRoom: (invite) => ipcRenderer.invoke('chat:join-room', invite),
  copyInvite: (invite) => ipcRenderer.invoke('chat:copy-invite', invite),
  send: (text) => ipcRenderer.invoke('chat:send', text),
  signal: (signal) => ipcRenderer.invoke('chat:signal', signal),
  onEvent: (cb) => {
    const listener = (_evt, raw) => cb(JSON.parse(raw))
    ipcRenderer.on('chat:from-worker', listener)
    return () => ipcRenderer.removeListener('chat:from-worker', listener)
  }
})
