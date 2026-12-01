const list = document.getElementById('messages')
const status = document.getElementById('status')
const form = document.getElementById('form')
const input = document.getElementById('input')

function add(from, text, mine = false) {
  const li = document.createElement('li')
  li.className = mine ? 'text-right' : ''
  li.innerHTML = `<span class="text-zinc-500 text-xs">${from}</span><div class="inline-block ml-2 rounded px-3 py-1 ${mine ? 'bg-emerald-700' : 'bg-zinc-800'}"></div>`
  li.querySelector('div').textContent = text
  list.appendChild(li)
  list.scrollTop = list.scrollHeight
}

let peers = 0
const showStatus = () => (status.textContent = `online · ${peers} peer${peers === 1 ? '' : 's'}`)

window.chat.onEvent((msg) => {
  if (msg.type === 'ready') showStatus()
  if (msg.type === 'peers') { peers = msg.count; showStatus() }
  if (msg.type === 'message') add(msg.from, msg.text)
})

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const text = input.value.trim()
  if (!text) return
  window.chat.send(text)
  add('you', text, true)
  input.value = ''
})
