import { DurableObject } from 'cloudflare:workers'

interface Env {
  ROOMS: DurableObjectNamespace<PokerRoom>
}

type RoomStatus = 'waiting' | 'voting' | 'revealed'
type RoomRow = { id: string; code: string; name: string; status: RoomStatus; created_at: string }
type ParticipantRow = {
  id: string
  room_id: string
  name: string
  vote: string | null
  is_moderator: number
  token: string
  created_at: string
}

const cards = new Set(['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕'])
const codeCharacters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function error(message: string, status: number): Response {
  return Response.json({ error: message }, { status })
}

function roomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (byte) => codeCharacters[byte % codeCharacters.length]).join('')
}

function validName(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength
}

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value: unknown = await request.json()
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null
  } catch (cause) {
    if (cause instanceof SyntaxError) return null
    throw cause
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return error('Ruta no encontrada.', 404)

    const origin = request.headers.get('Origin')
    if (origin && origin !== url.origin) return error('Origen no permitido.', 403)

    if (request.method === 'POST' && url.pathname === '/api/rooms') {
      const input = await body(request)
      if (!input || !validName(input.roomName, 80) || !validName(input.name, 40)) {
        return error('Indica un nombre de sala y un nombre válidos.', 400)
      }
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = roomCode()
        const stub = env.ROOMS.getByName(code)
        const response = await stub.fetch(new Request(`https://room.internal/${code}/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        }))
        if (response.status !== 409) return response
      }
      return error('No se pudo generar un código de sala. Intenta de nuevo.', 503)
    }

    const match = /^\/api\/rooms\/([A-Z2-9]{6})(?:\/(join|session|vote|status|leave|socket))?$/.exec(url.pathname)
    if (!match) return error('Ruta no encontrada.', 404)

    return env.ROOMS.getByName(match[1]).fetch(request)
  },
} satisfies ExportedHandler<Env>

export class PokerRoom extends DurableObject<Env> {
  private sql: SqlStorage

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`CREATE TABLE IF NOT EXISTS room (
      id TEXT PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL,
      status TEXT NOT NULL, created_at TEXT NOT NULL
    )`)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY, room_id TEXT NOT NULL, name TEXT NOT NULL,
      vote TEXT, is_moderator INTEGER NOT NULL, token TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    )`)
  }

  private getRoom(): RoomRow | null {
    return this.sql.exec<RoomRow>('SELECT * FROM room LIMIT 1').toArray()[0] ?? null
  }

  private getParticipant(token: string): ParticipantRow | null {
    return this.sql.exec<ParticipantRow>('SELECT * FROM participants WHERE token = ?', token).toArray()[0] ?? null
  }

  private authenticated(request: Request): ParticipantRow | null {
    const authorization = request.headers.get('Authorization')
    if (!authorization?.startsWith('Bearer ')) return null
    return this.getParticipant(authorization.slice(7))
  }

  private snapshot(room: RoomRow, current: ParticipantRow) {
    const participants = this.sql.exec<ParticipantRow>('SELECT * FROM participants ORDER BY rowid').toArray()
    return {
      room,
      participantId: current.id,
      participants: participants.map(({ token: _token, is_moderator, ...participant }) => ({
        ...participant,
        is_moderator: Boolean(is_moderator),
        vote: room.status !== 'revealed' && participant.id !== current.id && participant.vote !== null
          ? 'hidden'
          : participant.vote,
      })),
    }
  }

  private broadcast(): void {
    const room = this.getRoom()
    if (!room) return
    for (const socket of this.ctx.getWebSockets()) {
      const token: unknown = socket.deserializeAttachment()
      if (typeof token !== 'string') continue
      const participant = this.getParticipant(token)
      if (!participant) {
        socket.close(1008, 'Sesión finalizada')
        continue
      }
      try {
        socket.send(JSON.stringify({ type: 'snapshot', ...this.snapshot(room, participant) }))
      } catch (cause) {
        console.error('Error enviando actualización de sala:', cause)
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname
    const action = path.split('/').pop()
    const room = this.getRoom()

    if (action === 'create' && request.method === 'POST') {
      if (room) return error('El código ya está en uso.', 409)
      const input = await body(request)
      if (!input || !validName(input.roomName, 80) || !validName(input.name, 40)) {
        return error('Indica un nombre de sala y un nombre válidos.', 400)
      }
      if (this.getRoom()) return error('El código ya está en uso.', 409)
      const code = path.split('/')[1]
      const roomId = crypto.randomUUID()
      const participantId = crypto.randomUUID()
      const token = crypto.randomUUID()
      const now = new Date().toISOString()
      const roomName = input.roomName.trim()
      const participantName = input.name.trim()
      this.ctx.storage.transactionSync(() => {
        this.sql.exec('INSERT INTO room VALUES (?, ?, ?, ?, ?)', roomId, code, roomName, 'waiting', now)
        this.sql.exec('INSERT INTO participants VALUES (?, ?, ?, ?, ?, ?, ?)',
          participantId, roomId, participantName, null, 1, token, now)
      })
      return Response.json({ code, token }, { status: 201 })
    }

    if (!room) return error('Sala no encontrada.', 404)
    if (request.method === 'GET' && action === room.code) return Response.json(room)

    if (action === 'join' && request.method === 'POST') {
      const input = await body(request)
      if (!input || !validName(input.name, 40)) return error('Indica un nombre válido.', 400)
      const count = this.sql.exec<{ count: number }>('SELECT COUNT(*) AS count FROM participants').one().count
      if (count >= 15) return error('La sala ya tiene 15 participantes.', 409)
      const token = crypto.randomUUID()
      this.sql.exec('INSERT INTO participants VALUES (?, ?, ?, ?, ?, ?, ?)',
        crypto.randomUUID(), room.id, input.name.trim(), null, count === 0 ? 1 : 0, token, new Date().toISOString())
      this.broadcast()
      return Response.json({ code: room.code, token }, { status: 201 })
    }

    if (action === 'socket' && request.method === 'GET') {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return error('Se requiere una conexión WebSocket.', 426)
      }
      const pair = new WebSocketPair()
      this.ctx.acceptWebSocket(pair[1])
      return new Response(null, { status: 101, webSocket: pair[0] })
    }

    const participant = this.authenticated(request)
    if (!participant) return error('Tu sesión ya no es válida. Vuelve a unirte.', 401)

    if (action === 'session' && request.method === 'GET') {
      return Response.json(this.snapshot(room, participant))
    } else if (action === 'vote' && request.method === 'PUT') {
      const input = await body(request)
      if (!input || !(input.vote === null || (typeof input.vote === 'string' && cards.has(input.vote)))) {
        return error('La carta seleccionada no es válida.', 400)
      }
      if (!this.authenticated(request)) return error('Tu sesión ya no es válida. Vuelve a unirte.', 401)
      if (this.getRoom()?.status !== 'voting') return error('La votación no está activa.', 409)
      this.sql.exec('UPDATE participants SET vote = ? WHERE id = ?', input.vote as string | null, participant.id)
    } else if (action === 'status' && request.method === 'POST') {
      const input = await body(request)
      const current = this.authenticated(request)
      if (!current) return error('Tu sesión ya no es válida. Vuelve a unirte.', 401)
      if (!current.is_moderator) return error('Solo el moderador puede controlar la votación.', 403)
      const currentStatus = this.getRoom()?.status
      const status = input?.status
      if (!((currentStatus === 'waiting' && status === 'voting')
        || (currentStatus === 'voting' && status === 'revealed')
        || (currentStatus === 'revealed' && status === 'voting'))) {
        return error('La transición de estado no es válida.', 409)
      }
      this.ctx.storage.transactionSync(() => {
        if (currentStatus === 'revealed') this.sql.exec('UPDATE participants SET vote = NULL')
        this.sql.exec('UPDATE room SET status = ?', status)
      })
    } else if (action === 'leave' && request.method === 'POST') {
      this.ctx.storage.transactionSync(() => {
        this.sql.exec('DELETE FROM participants WHERE id = ?', participant.id)
        if (participant.is_moderator) {
          this.sql.exec('UPDATE participants SET is_moderator = 1 WHERE rowid = (SELECT MIN(rowid) FROM participants)')
        }
      })
    } else {
      return error('Ruta no encontrada.', 404)
    }

    this.broadcast()
    return Response.json({ ok: true })
  }

  webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): void {
    if (typeof socket.deserializeAttachment() === 'string') {
      socket.close(1008, 'Mensaje no permitido')
      return
    }
    let input: unknown
    try {
      input = typeof message === 'string' ? JSON.parse(message) : null
    } catch (cause) {
      if (!(cause instanceof SyntaxError)) throw cause
      socket.close(1008, 'Mensaje inválido')
      return
    }
    const token = input && typeof input === 'object' && 'token' in input ? input.token : null
    const participant = typeof token === 'string' ? this.getParticipant(token) : null
    const room = this.getRoom()
    if (!participant || !room) {
      socket.send(JSON.stringify({ type: 'error', code: 'invalid_session' }))
      socket.close(1008, 'Sesión inválida')
      return
    }
    socket.serializeAttachment(token)
    socket.send(JSON.stringify({ type: 'snapshot', ...this.snapshot(room, participant) }))
  }

  webSocketError(_socket: WebSocket, cause: unknown): void {
    console.error('Error de WebSocket:', cause)
  }

  webSocketClose(socket: WebSocket, code: number, reason: string): void {
    if (code === 1005 || code === 1006 || code === 1015) socket.close()
    else socket.close(code, reason)
  }
}
