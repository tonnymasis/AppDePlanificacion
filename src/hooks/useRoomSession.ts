import { useEffect, useState } from 'react'
import { api, getSessionToken, removeSessionToken, setSessionToken } from '../lib/api'
import type { Participant, Room, RoomSnapshot } from '../types'

export function useRoomSession(code: string) {
  const [room, setRoom] = useState<Room | null>(null)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [participantId, setParticipantId] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(() => getSessionToken(code))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setRoom(null)
    setParticipants([])
    setParticipantId(null)
    setToken(getSessionToken(code))
    api.room(code)
      .then((data) => { if (active) setRoom(data) })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'No se pudo cargar la sala.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [code])

  useEffect(() => {
    if (!room || !token) {
      setConnected(false)
      return
    }

    let active = true
    let retry: ReturnType<typeof setTimeout> | undefined
    let socket: WebSocket
    let delay = 1000

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(`${protocol}//${window.location.host}/api/rooms/${code}/socket`)
      socket.onopen = () => socket.send(JSON.stringify({ token }))
      socket.onmessage = (event: MessageEvent<string>) => {
        let message: (RoomSnapshot & { type: 'snapshot' }) | { type: 'error'; code: string }
        try {
          message = JSON.parse(event.data)
        } catch (cause) {
          console.error('Respuesta de sala inválida:', cause)
          socket.close()
          return
        }
        if (!active) return
        if (message.type === 'error' && message.code === 'invalid_session') {
          removeSessionToken(code)
          setToken(null)
          setParticipantId(null)
          setParticipants([])
          return
        }
        if (message.type === 'snapshot') {
          setRoom(message.room)
          setParticipants(message.participants)
          setParticipantId(message.participantId)
          setConnected(true)
          delay = 1000
        }
      }
      socket.onerror = () => socket.close()
      socket.onclose = () => {
        if (!active) return
        setConnected(false)
        retry = setTimeout(connect, delay)
        delay = Math.min(delay * 2, 10000)
      }
    }
    connect()
    return () => {
      active = false
      clearTimeout(retry)
      socket.close()
    }
  }, [code, room?.id, token])

  const join = async (name: string) => {
    const session = await api.join(code, name)
    setSessionToken(code, session.token)
    setToken(session.token)
  }

  const leave = async () => {
    if (!token) return
    await api.leave(code, token)
    removeSessionToken(code)
    setToken(null)
  }

  return { room, participants, participantId, token, loading, error, connected, join, leave }
}
