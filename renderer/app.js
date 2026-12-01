const list = document.getElementById('messages')
const status = document.getElementById('status')
const form = document.getElementById('form')
const input = document.getElementById('input')
const lobby = document.getElementById('lobby')
const chatPanel = document.getElementById('chat')
const create = document.getElementById('create')
const joinForm = document.getElementById('join-form')
const inviteInput = document.getElementById('invite-input')
const joinError = document.getElementById('join-error')
const invite = document.getElementById('invite')
const copy = document.getElementById('copy')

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
  if (msg.type === 'room') {
    invite.value = msg.invite
    lobby.classList.add('hidden')
    chatPanel.classList.remove('hidden')
    chatPanel.classList.add('flex')
    status.textContent = 'joining swarm…'
  }
  if (msg.type === 'ready') showStatus()
  if (msg.type === 'peers') { peers = msg.count; showStatus() }
  if (msg.type === 'message') add(msg.from, msg.text)
})

create.addEventListener('click', () => window.chat.createRoom())

joinForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  joinError.classList.add('hidden')
  try {
    await window.chat.joinRoom(inviteInput.value)
  } catch (error) {
    joinError.textContent = error.message.includes('Invalid invite') ? 'Paste a valid Pear Chat invite.' : 'Could not join room.'
    joinError.classList.remove('hidden')
  }
})

copy.addEventListener('click', async () => {
  await window.chat.copyInvite(invite.value)
  copy.textContent = 'Copied'
  setTimeout(() => (copy.textContent = 'Copy invite'), 1500)
})

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const text = input.value.trim()
  if (!text) return
  window.chat.send(text)
  add('you', text, true)
  input.value = ''
})
