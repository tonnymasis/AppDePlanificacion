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
  created_at: string
}

export interface RoomSnapshot {
  room: Room
  participantId: string
  participants: Participant[]
}
