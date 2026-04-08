import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Participant } from '../types'

export function useParticipants(roomId: string | undefined) {
  const [participants, setParticipants] = useState<Participant[]>([])

  useEffect(() => {
    if (!roomId) return

    // Initial fetch
    const fetchParticipants = async () => {
      const { data } = await supabase
        .from('participants')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })

      if (data) setParticipants(data as Participant[])
    }

    fetchParticipants()

    // Realtime subscriptions
    const channel = supabase
      .channel(`participants_${roomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'participants', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const newParticipant = payload.new as Participant
          setParticipants((prev) => {
            if (prev.find((p) => p.id === newParticipant.id)) return prev
            return [...prev, newParticipant]
          })
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'participants', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const updated = payload.new as Participant
          setParticipants((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'participants', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const deleted = payload.old as Partial<Participant>
          if (deleted.id) {
            setParticipants((prev) => prev.filter((p) => p.id !== deleted.id))
          }
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [roomId])

  const submitVote = async (participantId: string, vote: string | null) => {
    const { error } = await supabase
      .from('participants')
      .update({ vote })
      .eq('id', participantId)
    if (error) console.error('Error enviando voto:', error)
  }

  const resetVotes = async () => {
    if (!roomId) return
    const { error } = await supabase
      .from('participants')
      .update({ vote: null })
      .eq('room_id', roomId)
    if (error) console.error('Error reiniciando votos:', error)
  }

  return { participants, submitVote, resetVotes }
}
