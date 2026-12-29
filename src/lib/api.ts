import type { Room, RoomSnapshot, RoomStatus } from '../types'

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

interface Session {
  code: string
  token: string
}

export function getSessionToken(code: string): string | null {
  return sessionStorage.getItem(`poker_session_${code}`)
}

export function setSessionToken(code: string, token: string): void {
  sessionStorage.setItem(`poker_session_${code}`, token)
}

export function removeSessionToken(code: string): void {
  sessionStorage.removeItem(`poker_session_${code}`)
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`/api${path}`, { ...options, headers })
  const data = await response.json() as { error?: string } & T
  if (!response.ok) throw new ApiError(data.error || 'No se pudo completar la operación.', response.status)
  return data
}

export const api = {
  create: (roomName: string, name: string) =>
    request<Session>('/rooms', { method: 'POST', body: JSON.stringify({ roomName, name }) }),
  room: (code: string) => request<Room>(`/rooms/${code}`),
  join: (code: string, name: string) =>
    request<Session>(`/rooms/${code}/join`, { method: 'POST', body: JSON.stringify({ name }) }),
  session: (code: string, token: string) => request<RoomSnapshot>(`/rooms/${code}/session`, {}, token),
  vote: (code: string, token: string, vote: string | null) =>
    request<{ ok: boolean }>(`/rooms/${code}/vote`, { method: 'PUT', body: JSON.stringify({ vote }) }, token),
  status: (code: string, token: string, status: RoomStatus) =>
    request<{ ok: boolean }>(`/rooms/${code}/status`, { method: 'POST', body: JSON.stringify({ status }) }, token),
  leave: (code: string, token: string) =>
    request<{ ok: boolean }>(`/rooms/${code}/leave`, { method: 'POST' }, token),
}
