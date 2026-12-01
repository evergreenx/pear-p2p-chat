// Headless smoke test: spawns two Bare workers on one random topic and checks a message gets through.
const PearRuntime = require('pear-runtime')
const crypto = require('crypto')
const path = require('path')
const topic = crypto.randomBytes(32).toString('hex')
const file = path.join(__dirname, 'workers', 'main.mjs')
const a = PearRuntime.run(file, [topic])
const b = PearRuntime.run(file, [topic])
const done = (ok, msg) => { console.log(ok ? 'PASS' : 'FAIL', msg); a.destroy(); b.destroy(); process.exit(ok ? 0 : 1) }
  setTimeout(() => done(false, 'timeout'), 120000)
let sent = false
a.on('data', (d) => {
  const m = JSON.parse(d)
  console.log('A', m)
    if (m.type === 'peers' && m.count > 0 && !sent) {
      sent = true
      a.write(Buffer.from(JSON.stringify({ type: 'chat', text: 'hello from A' })))
    }
})
b.on('data', (d) => {
  const m = JSON.parse(d)
  console.log('B', m)
  if (m.type === 'message') done(m.text === 'hello from A', 'B got: ' + m.text)
})
for (const w of [a, b]) w.stderr.on('data', (d) => console.error('[worker]', d.toString()))
