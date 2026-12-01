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
const call = document.getElementById('call')
const decline = document.getElementById('decline')
const callStatus = document.getElementById('call-status')
const videoPanel = document.getElementById('video-panel')
const localVideo = document.getElementById('local-video')
const remoteVideo = document.getElementById('remote-video')

function add(from, text, mine = false) {
  const li = document.createElement('li')
  li.className = mine ? 'text-right' : ''
  li.innerHTML = `<span class="text-zinc-500 text-xs">${from}</span><div class="inline-block ml-2 rounded px-3 py-1 ${mine ? 'bg-emerald-700' : 'bg-zinc-800'}"></div>`
  li.querySelector('div').textContent = text
  list.appendChild(li)
  list.scrollTop = list.scrollHeight
}

let peers = 0
let peerConnection = null
let localStream = null
let pendingCandidates = []
let pendingOffer = null
let callInitiator = false
let retryTimer = null
let retryCount = 0
const showStatus = () => (status.textContent = `online · ${peers} peer${peers === 1 ? '' : 's'}`)

function showVideoPanel() {
  videoPanel.classList.remove('hidden')
  videoPanel.classList.add('grid')
}

async function getLocalMedia() {
  if (localStream) return localStream
  callStatus.textContent = 'Waiting for camera permission…'
  localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  localVideo.srcObject = localStream
  showVideoPanel()
  return localStream
}

async function getPeerConnection() {
  if (peerConnection) return peerConnection
  const stream = await getLocalMedia()
  peerConnection = new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  })
  peerConnection.onicecandidate = ({ candidate }) => {
    if (candidate) window.chat.signal({ candidate: candidate.toJSON() })
  }
  peerConnection.ontrack = ({ streams }) => {
    remoteVideo.srcObject = streams[0]
    showVideoPanel()
  }
  peerConnection.onconnectionstatechange = () => {
    if (!peerConnection) return
    const state = peerConnection.connectionState
    callStatus.textContent = state === 'connected' ? 'Direct video connected' : `Video ${state}`
    if (state === 'connected') {
      clearTimeout(retryTimer)
      call.textContent = 'End video'
      call.disabled = false
    }
    if (state === 'failed') endCall(false)
  }
  for (const track of stream.getTracks()) peerConnection.addTrack(track, stream)
  return peerConnection
}

function scheduleRetry() {
  clearTimeout(retryTimer)
  retryTimer = setTimeout(async () => {
    if (!peerConnection || peerConnection.connectionState === 'connected' || !callInitiator) return
    if (retryCount >= 1) {
      endCall(false)
      callStatus.textContent = 'Video connection failed'
      return
    }
    retryCount += 1
    callStatus.textContent = 'Retrying video…'
    const offer = await peerConnection.createOffer({ iceRestart: true })
    await peerConnection.setLocalDescription(offer)
    await window.chat.signal({ description: peerConnection.localDescription.toJSON() })
    scheduleRetry()
  }, 15000)
}

async function handleSignal(signal) {
  if (signal.hangup) {
    endCall(false)
    return
  }

  if (signal.description) {
    if (signal.description.type === 'offer' && !peerConnection) {
      pendingOffer = signal.description
      callStatus.textContent = 'Incoming video call'
      call.textContent = 'Accept video'
      call.disabled = false
      decline.classList.remove('hidden')
      return
    }
    const connection = await getPeerConnection()
    await connection.setRemoteDescription(signal.description)
    while (pendingCandidates.length) await connection.addIceCandidate(pendingCandidates.shift())
    if (signal.description.type === 'offer') {
      const answer = await connection.createAnswer()
      await connection.setLocalDescription(answer)
      await window.chat.signal({ description: connection.localDescription.toJSON() })
      callStatus.textContent = 'Connecting video…'
    }
  }
  if (signal.candidate) {
    if (!peerConnection || !peerConnection.remoteDescription) pendingCandidates.push(signal.candidate)
    else await peerConnection.addIceCandidate(signal.candidate)
  }
}

async function acceptCall() {
  const offer = pendingOffer
  pendingOffer = null
  callInitiator = false
  decline.classList.add('hidden')
  const connection = await getPeerConnection()
  await connection.setRemoteDescription(offer)
  while (pendingCandidates.length) await connection.addIceCandidate(pendingCandidates.shift())
  const answer = await connection.createAnswer()
  await connection.setLocalDescription(answer)
  await window.chat.signal({ description: connection.localDescription.toJSON() })
  callStatus.textContent = 'Connecting video…'
  call.textContent = 'End video'
}

function declineCall() {
  window.chat.signal({ hangup: true })
  endCall(false)
}

function endCall(notify = true) {
  if (notify && (peerConnection || pendingOffer)) window.chat.signal({ hangup: true })
  if (peerConnection) peerConnection.close()
  if (localStream) {
    for (const track of localStream.getTracks()) track.stop()
  }
  peerConnection = null
  localStream = null
  pendingCandidates = []
  pendingOffer = null
  callInitiator = false
  retryCount = 0
  clearTimeout(retryTimer)
  retryTimer = null
  localVideo.srcObject = null
  remoteVideo.srcObject = null
  videoPanel.classList.add('hidden')
  videoPanel.classList.remove('grid')
  decline.classList.add('hidden')
  call.textContent = 'Start video'
  call.disabled = peers === 0
  callStatus.textContent = 'Video is off'
}

call.addEventListener('click', async () => {
  call.disabled = true
  try {
    if (pendingOffer) {
      await acceptCall()
      call.disabled = false
      return
    }
    if (peerConnection) {
      endCall()
      return
    }
    const connection = await getPeerConnection()
    callInitiator = true
    retryCount = 0
    const offer = await connection.createOffer()
    await connection.setLocalDescription(offer)
    await window.chat.signal({ description: connection.localDescription.toJSON() })
    callStatus.textContent = 'Calling peer…'
    call.textContent = 'End video'
    call.disabled = false
    scheduleRetry()
  } catch {
    endCall(false)
    callStatus.textContent = 'Camera or microphone unavailable'
  }
})

decline.addEventListener('click', declineCall)

window.chat.onEvent(async (msg) => {
  if (msg.type === 'room') {
    invite.value = msg.invite
    lobby.classList.add('hidden')
    chatPanel.classList.remove('hidden')
    chatPanel.classList.add('flex')
    status.textContent = 'joining swarm…'
  }
  if (msg.type === 'ready') showStatus()
  if (msg.type === 'peers') {
    peers = msg.count
    call.disabled = peers === 0
    showStatus()
    if (peers === 0 && peerConnection) endCall(false)
  }
  if (msg.type === 'message') add(msg.from, msg.text)
  if (msg.type === 'signal') {
    try {
      await handleSignal(msg.signal)
    } catch {
      endCall(false)
      callStatus.textContent = 'Video connection failed'
    }
  }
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

window.addEventListener('beforeunload', () => endCall(false))
