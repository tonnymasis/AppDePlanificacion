import { test } from 'node:test'
import assert from 'node:assert/strict'

const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:8787'

async function request(path, { method = 'GET', token, data, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  return { status: response.status, data: await response.json() }
}

async function connect(code, token) {
  const url = new URL(`/api/rooms/${code}/socket`, baseUrl)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(url)
  const messages = []
  let wake
  socket.addEventListener('message', (event) => {
    messages.push(JSON.parse(event.data))
    if (wake) wake()
  })
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  socket.send(JSON.stringify({ token }))
  const next = async (predicate) => {
    const deadline = Date.now() + 5000
    while (Date.now() < deadline) {
      const index = messages.findIndex(predicate)
      if (index !== -1) return messages.splice(index, 1)[0]
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, Math.max(0, deadline - Date.now()))
        wake = () => { clearTimeout(timer); resolve() }
      })
      wake = undefined
    }
    throw new Error('No llegó la actualización de la sala.')
  }
  return { socket, next }
}

test('salas, permisos, votos privados, reconexión y límite de participantes', async (t) => {
  const created = await request('/rooms', { method: 'POST', data: { roomName: 'Sprint', name: 'Moderadora' } })
  assert.equal(created.status, 201)
  const { code, token: moderator } = created.data
  assert.match(code, /^[A-Z2-9]{6}$/)
  const path = `/rooms/${code}`
  assert.equal((await request(path)).data.name, 'Sprint')
  assert.equal((await request('/rooms/AAAAAA')).status, 404)

  const joined = await request(`${path}/join`, { method: 'POST', data: { name: 'Participante' } })
  assert.equal(joined.status, 201)
  const voter = joined.data.token
  const moderatorSocket = await connect(code, moderator)
  const voterSocket = await connect(code, voter)
  t.after(() => { moderatorSocket.socket.close(); voterSocket.socket.close() })
  await moderatorSocket.next((m) => m.type === 'snapshot')
  await voterSocket.next((m) => m.type === 'snapshot')

  assert.equal((await request(`${path}/status`, { method: 'POST', token: voter, data: { status: 'voting' } })).status, 403)
  assert.equal((await request(`${path}/status`, { method: 'POST', data: { status: 'voting' } })).status, 401)
  assert.equal((await request(`${path}/status`, { method: 'POST', token: moderator, data: { status: 'revealed' } })).status, 409)
  assert.equal((await request(`${path}/status`, {
    method: 'POST', token: moderator, data: { status: 'voting' }, headers: { Origin: 'https://otro.example' },
  })).status, 403)
  assert.equal((await request(`${path}/status`, { method: 'POST', token: moderator, data: { status: 'voting' } })).status, 200)
  await moderatorSocket.next((m) => m.room?.status === 'voting')
  assert.equal((await request(`${path}/vote`, { method: 'PUT', token: voter, data: { vote: '999' } })).status, 400)
  assert.equal((await request(`${path}/vote`, { method: 'PUT', token: voter, data: { vote: '13' } })).status, 200)

  const hidden = await moderatorSocket.next((m) => m.participants?.some((p) => p.name === 'Participante' && p.vote === 'hidden'))
  assert.equal(hidden.participants.find((p) => p.name === 'Participante').vote, 'hidden')
  assert.ok(hidden.participants.every((p) => !('token' in p)))
  const own = await voterSocket.next((m) => m.participants?.some((p) => p.name === 'Participante' && p.vote === '13'))
  assert.equal(own.participants.find((p) => p.name === 'Participante').vote, '13')
  const session = await request(`${path}/session`, { token: moderator })
  assert.equal(session.data.participants.find((p) => p.name === 'Participante').vote, 'hidden')

  assert.equal((await request(`${path}/status`, { method: 'POST', token: moderator, data: { status: 'revealed' } })).status, 200)
  const revealed = await moderatorSocket.next((m) => m.room?.status === 'revealed')
  assert.equal(revealed.participants.find((p) => p.name === 'Participante').vote, '13')
  assert.equal((await request(`${path}/vote`, { method: 'PUT', token: voter, data: { vote: '5' } })).status, 409)

  const reconnected = await connect(code, voter)
  t.after(() => reconnected.socket.close())
  const restored = await reconnected.next((m) => m.type === 'snapshot')
  assert.equal(restored.room.status, 'revealed')
  assert.equal(restored.participants.find((p) => p.name === 'Participante').vote, '13')

  assert.equal((await request(`${path}/status`, { method: 'POST', token: moderator, data: { status: 'voting' } })).status, 200)
  const reset = await moderatorSocket.next((m) => m.room?.status === 'voting' && m.participants.every((p) => p.vote === null))
  assert.ok(reset.participants.every((p) => p.vote === null))

  for (let i = 0; i < 13; i++) {
    assert.equal((await request(`${path}/join`, { method: 'POST', data: { name: `Persona ${i}` } })).status, 201)
  }
  assert.equal((await request(`${path}/join`, { method: 'POST', data: { name: 'Exceso' } })).status, 409)
  assert.equal((await request(`${path}/leave`, { method: 'POST', token: moderator })).status, 200)
  const promoted = await request(`${path}/session`, { token: voter })
  assert.equal(promoted.data.participants.find((p) => p.name === 'Participante').is_moderator, true)
  assert.equal((await request(`${path}/session`, { token: moderator })).status, 401)
  assert.equal((await request(`${path}/status`, { method: 'POST', token: voter, data: { status: 'revealed' } })).status, 200)
})

test('una sala vacía asigna moderador al siguiente participante', async (t) => {
  const created = await request('/rooms', { method: 'POST', data: { roomName: 'Sala vacía', name: 'Primero' } })
  const { code, token } = created.data
  const path = `/rooms/${code}`
  assert.equal((await request(`${path}/leave`, { method: 'POST', token })).status, 200)
  const joined = await request(`${path}/join`, { method: 'POST', data: { name: 'Nuevo' } })
  assert.equal(joined.status, 201)
  const snapshot = await request(`${path}/session`, { token: joined.data.token })
  assert.equal(snapshot.data.participants[0].is_moderator, true)
  assert.equal((await request(`${path}/status`, {
    method: 'POST', token: joined.data.token, data: { status: 'voting' },
  })).status, 200)

  const invalid = await connect(code, token)
  t.after(() => invalid.socket.close())
  const message = await invalid.next((m) => m.type === 'error')
  assert.equal(message.code, 'invalid_session')
})
