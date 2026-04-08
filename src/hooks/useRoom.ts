import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Room } from '../types'

export function useRoom(roomCode: string) {
  const [room, setRoom] = useState<Room | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Initial fetch
  useEffect(() => {
    let mounted = true

    const fetchRoom = async () => {
      const { data, error: fetchError } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', roomCode)
        .single()

      if (!mounted) return

      if (fetchError || !data) {
        setError('Sala no encontrada')
      } else {
        setRoom(data as Room)
      }
      setLoading(false)
    }

    fetchRoom()
    return () => { mounted = false }
  }, [roomCode])

  // Realtime subscription for room status changes
  useEffect(() => {
    if (!room?.id) return

    const channel = supabase
      .channel(`room_${room.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          setRoom(payload.new as Room)
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [room?.id])

  const updateRoomStatus = async (status: Room['status']) => {
    if (!room) return
    const { error: updateError } = await supabase
      .from('rooms')
      .update({ status })
      .eq('id', room.id)
    if (updateError) console.error('Error actualizando estado:', updateError)
  }

  return { room, loading, error, updateRoomStatus }
}
