import Hyperswarm from 'hyperswarm'
import b4a from 'b4a'

const topic = b4a.from(Bare.argv[2], 'hex')
const swarm = new Hyperswarm()
const conns = []

swarm.on('connection', (conn) => {
  const id = b4a.toString(conn.remotePublicKey, 'hex').slice(0, 6)
  let pending = ''
  conns.push(conn)
  Bare.IPC.write(JSON.stringify({ type: 'peers', count: conns.length }))

  conn.on('data', (data) => {
    pending += b4a.toString(data)
    let boundary = pending.indexOf('\n')
    while (boundary !== -1) {
      const line = pending.slice(0, boundary)
      pending = pending.slice(boundary + 1)
      try {
        const payload = JSON.parse(line)
        if (payload.type === 'chat' && typeof payload.text === 'string') {
          Bare.IPC.write(JSON.stringify({ type: 'message', from: id, text: payload.text }))
        }
        if (payload.type === 'signal' && payload.signal) {
          Bare.IPC.write(JSON.stringify({ type: 'signal', from: id, signal: payload.signal }))
        }
      } catch {}
      boundary = pending.indexOf('\n')
    }
  })
  conn.on('error', () => {})
  conn.once('close', () => {
    conns.splice(conns.indexOf(conn), 1)
    Bare.IPC.write(JSON.stringify({ type: 'peers', count: conns.length }))
  })
})

Bare.IPC.on('data', (data) => {
  const payload = b4a.toString(data)
  for (const conn of conns) conn.write(`${payload}\n`)
})

await swarm.join(topic, { client: true, server: true }).flushed()
Bare.IPC.write(JSON.stringify({ type: 'ready', topic: Bare.argv[2] }))
