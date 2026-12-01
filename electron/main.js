const { app, BrowserWindow, clipboard, ipcMain } = require('electron')
const path = require('path')
const crypto = require('crypto')
const PearRuntime = require('pear-runtime')

const INVITE_PREFIX = 'pear-chat://room/'

if (process.argv.includes('--second')) {
  app.setPath('userData', path.join(app.getPath('userData'), 'second'))
}

let worker = null

function parseInvite(invite) {
  const value = String(invite).trim()
  const topic = value.startsWith(INVITE_PREFIX) ? value.slice(INVITE_PREFIX.length) : value
  if (!/^[0-9a-f]{64}$/i.test(topic)) throw new Error('Invalid invite link')
  return topic.toLowerCase()
}

function startRoom(win, topic) {
  if (worker) worker.destroy()
  worker = PearRuntime.run(path.join(__dirname, '..', 'workers', 'main.mjs'), [topic])

  worker.on('data', (data) => {
    if (!win.isDestroyed()) win.webContents.send('chat:from-worker', data.toString())
  })
  worker.stderr.on('data', (data) => console.error('[worker]', data.toString()))

  const invite = `${INVITE_PREFIX}${topic}`
  win.webContents.send('chat:from-worker', JSON.stringify({ type: 'room', invite }))
  return invite
}

function writeToWorker(payload) {
  if (!worker) throw new Error('Join a room before sending')
  worker.write(Buffer.from(JSON.stringify(payload)))
}

function createWindow() {
  const win = new BrowserWindow({
    width: 480,
    height: 720,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })

  ipcMain.handle('chat:create-room', () => {
    return startRoom(win, crypto.randomBytes(32).toString('hex'))
  })

  ipcMain.handle('chat:join-room', (_evt, invite) => {
    return startRoom(win, parseInvite(invite))
  })

  ipcMain.handle('chat:send', (_evt, text) => {
    if (typeof text !== 'string' || text.length > 4000) throw new Error('Invalid message')
    writeToWorker({ type: 'chat', text })
  })

  ipcMain.handle('chat:signal', (_evt, signal) => {
    const encoded = JSON.stringify(signal)
    if (!signal || typeof signal !== 'object' || encoded.length > 100000) {
      throw new Error('Invalid WebRTC signal')
    }
    writeToWorker({ type: 'signal', signal })
  })

  ipcMain.handle('chat:copy-invite', (_evt, invite) => {
    clipboard.writeText(`${INVITE_PREFIX}${parseInvite(invite)}`)
  })

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (worker) worker.destroy()
  app.quit()
})
