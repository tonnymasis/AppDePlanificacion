import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useRoom } from '../hooks/useRoom'
import { useParticipants } from '../hooks/useParticipants'
import PokerTable from '../components/PokerTable'
import VotingCards from '../components/VotingCards'
import ControlPanel from '../components/ControlPanel'
import ResultsPanel from '../components/ResultsPanel'
import type { Participant } from '../types'

export default function Room() {
  const { roomCode } = useParams<{ roomCode: string }>()
  const navigate = useNavigate()

  // The stored participant ID for this session
  const [participantId, setParticipantId] = useState<string | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)

  // Join form (shown when not yet a participant)
  const [joinName, setJoinName] = useState('')
  const [joiningLoading, setJoiningLoading] = useState(false)
  const [joinError, setJoinError] = useState('')

  const { room, loading: roomLoading, error: roomError, updateRoomStatus } = useRoom(roomCode!)
  const { participants, submitVote, resetVotes } = useParticipants(room?.id)

  // Derive current participant reactively from participants list
  const currentParticipant: Participant | null =
    participants.find((p) => p.id === participantId) ?? null

  // On room load, check if we already have a participant in sessionStorage
  useEffect(() => {
    if (roomLoading || !room) return

    const storedId = sessionStorage.getItem(`participant_${roomCode}`)
    if (!storedId) {
      setCheckingSession(false)
      return
    }

    supabase
      .from('participants')
      .select('id')
      .eq('id', storedId)
      .single()
      .then(({ data }) => {
        if (data) setParticipantId(storedId)
        setCheckingSession(false)
      })
  }, [room, roomLoading, roomCode])

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!joinName.trim() || !room) return

    setJoiningLoading(true)
    setJoinError('')

    const { data, error } = await supabase
      .from('participants')
      .insert({
        room_id: room.id,
        name: joinName.trim(),
        is_moderator: false,
        session_id: crypto.randomUUID(),
      })
      .select()
      .single()

    if (error || !data) {
      setJoinError('No se pudo unir a la sala. Intenta de nuevo.')
      setJoiningLoading(false)
      return
    }

    sessionStorage.setItem(`participant_${roomCode}`, data.id)
    setParticipantId(data.id)
    setJoiningLoading(false)
  }

  const handleVote = async (value: string) => {
    if (!currentParticipant || !room) return
    if (room.status !== 'voting') return
    // Toggle: clicking the selected card deselects it
    const newVote = currentParticipant.vote === value ? null : value
    await submitVote(currentParticipant.id, newVote)
  }

  const handleStartVoting = () => updateRoomStatus('voting')
  const handleReveal = () => updateRoomStatus('revealed')

  const handleReset = async () => {
    await resetVotes()
    await updateRoomStatus('voting')
  }

  const handleLeave = async () => {
    if (currentParticipant) {
      await supabase.from('participants').delete().eq('id', currentParticipant.id)
      sessionStorage.removeItem(`participant_${roomCode}`)
    }
    navigate('/')
  }

  // ── Loading states ────────────────────────────────────────────────────────
  if (roomLoading || checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-2xl animate-pulse">🃏</div>
          <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-emerald-300/60 text-sm">Cargando sala…</span>
        </div>
      </div>
    )
  }

  if (roomError || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-4 bg-white/5 border border-white/10 rounded-3xl p-10 backdrop-blur-md">
          <p className="text-red-300 text-2xl font-bold">Sala no encontrada</p>
          <p className="text-white/40 text-sm">
            El código <span className="font-mono text-emerald-300">{roomCode}</span> no existe o expiró.
          </p>
          <button
            onClick={() => navigate('/')}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold px-8 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-emerald-900/50"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    )
  }

  // ── Join modal (no participant yet) ───────────────────────────────────────
  if (!currentParticipant && !checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/5 backdrop-blur-md rounded-3xl p-8 w-full max-w-sm shadow-2xl border border-white/10">
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-xl shadow-emerald-900/50 mb-4 text-3xl">🃏</div>
            <h2 className="text-xl font-bold text-white">Unirse a la sala</h2>
            <p className="text-emerald-300/60 text-sm mt-1">{room.name}</p>
          </div>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-300/80 mb-2 uppercase tracking-widest">
                Tu nombre
              </label>
              <input
                type="text"
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                placeholder="ej: María Torres"
                className="w-full bg-white/5 text-white rounded-xl px-4 py-3 border border-white/10 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 focus:outline-none placeholder-white/20 transition-all"
                maxLength={40}
                autoFocus
                required
              />
            </div>
            {joinError && (
              <p className="text-red-300 text-sm bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-xl">{joinError}</p>
            )}
            <button
              type="submit"
              disabled={joiningLoading}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:from-gray-600 disabled:to-gray-600 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow-lg hover:shadow-emerald-900/50 hover:-translate-y-0.5 active:translate-y-0"
            >
              {joiningLoading ? 'Uniéndose…' : '→ Unirse'}
            </button>
          </form>
          <button
            onClick={() => navigate('/')}
            className="mt-4 text-white/30 hover:text-white/60 text-sm w-full text-center transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    )
  }

  // ── Main room UI ──────────────────────────────────────────────────────────
  const isModerator = currentParticipant?.is_moderator ?? false

  return (
    <div className="min-h-screen flex flex-col">
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-teal-400/10 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative bg-white/5 backdrop-blur-md border-b border-white/10 px-5 py-3 flex items-center justify-between flex-shrink-0">
        <div className="min-w-0">
          <h1 className="text-white font-bold text-base leading-tight truncate">{room.name}</h1>
          <div className="flex items-center gap-2 text-xs mt-0.5">
            <span className="text-white/40">Código:</span>
            <span className="font-mono text-emerald-300 font-bold tracking-widest bg-emerald-900/40 px-2 py-0.5 rounded-md">{room.code}</span>
            {isModerator && (
              <span className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white px-2 py-0.5 rounded-full text-xs font-bold shadow-sm">
                👑 Moderador
              </span>
            )}
          </div>
        </div>
        <button
          onClick={handleLeave}
          className="text-white/30 hover:text-red-400 text-sm transition-colors flex-shrink-0 ml-4 hover:bg-red-900/20 px-3 py-1.5 rounded-lg"
        >
          Salir
        </button>
      </header>

      {/* Poker table area */}
      <div className="relative flex-1 flex items-center justify-center p-4 overflow-hidden">
        <div
          className="relative w-full max-w-3xl"
          style={{ height: 'clamp(300px, 45vh, 480px)' }}
        >
          <PokerTable
            participants={participants}
            currentParticipantId={currentParticipant?.id ?? ''}
            roomStatus={room.status}
          />
          {/* Control panel overlay in the center */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="pointer-events-auto">
              <ControlPanel
                roomStatus={room.status}
                isModerator={isModerator}
                participants={participants}
                onStartVoting={handleStartVoting}
                onReveal={handleReveal}
                onReset={handleReset}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results panel */}
      {room.status === 'revealed' && (
        <div className="relative px-4 pb-4 flex-shrink-0">
          <ResultsPanel participants={participants} />
        </div>
      )}

      {/* Voting cards */}
      {room.status === 'voting' && (
        <div className="relative pb-6 flex-shrink-0">
          <VotingCards
            currentVote={currentParticipant?.vote ?? null}
            onVote={handleVote}
          />
        </div>
      )}
    </div>
  )
}
