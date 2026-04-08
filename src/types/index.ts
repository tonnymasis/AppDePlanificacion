export type RoomStatus = 'waiting' | 'voting' | 'revealed'

export interface Room {
  id: string
  code: string
  name: string
  status: RoomStatus
  created_at: string
}

export interface Participant {
  id: string
  room_id: string
  name: string
  vote: string | null
  is_moderator: boolean
  session_id: string
  created_at: string
}
