const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const os = require('os')
const crypto = require('crypto')
const PearRuntime = require('pear-runtime')

const topic = crypto
  .createHash('sha256')
  .update('pear-getting-started-chat:' + os.userInfo().username)
  .digest('hex')

if (process.argv.includes('--second')) {
  app.setPath('userData', path.join(app.getPath('userData'), 'second'))
}

let worker = null

function createWindow() {
  const win = new BrowserWindow({
    width: 480,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })

  worker = PearRuntime.run(path.join(__dirname, '..', 'workers', 'main.mjs'), [topic])

  worker.on('data', (data) => {
    if (!win.isDestroyed()) win.webContents.send('chat:from-worker', data.toString())
  })
  worker.stderr.on('data', (data) => console.error('[worker]', data.toString()))

  ipcMain.handle('chat:send', (_evt, text) => {
    worker.write(Buffer.from(text))
  })

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (worker) worker.destroy()
  app.quit()
})
