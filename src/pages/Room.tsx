import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useRoomSession } from '../hooks/useRoomSession'
import PokerTable from '../components/PokerTable'
import ParticipantSeat from '../components/ParticipantSeat'
import VotingCards from '../components/VotingCards'
import ControlPanel from '../components/ControlPanel'
import ResultsPanel from '../components/ResultsPanel'
import type { Participant } from '../types'

export default function Room() {
  const { roomCode: code } = useParams<{ roomCode: string }>()
  const roomCode = (code ?? '').toUpperCase()
  const navigate = useNavigate()

  const [joinName, setJoinName] = useState('')
  const [joiningLoading, setJoiningLoading] = useState(false)
  const [joinError, setJoinError] = useState('')
  const [actionError, setActionError] = useState('')

  const { room, participants, participantId, token, loading: roomLoading, error: roomError, connected, join, leave } = useRoomSession(roomCode)

  // Derive current participant reactively from participants list
  const currentParticipant: Participant | null =
    participants.find((p) => p.id === participantId) ?? null

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!joinName.trim() || !room) return

    setJoiningLoading(true)
    setJoinError('')

    try {
      await join(joinName.trim())
    } catch (cause) {
      setJoinError(cause instanceof Error ? cause.message : 'No se pudo unir a la sala.')
    } finally {
      setJoiningLoading(false)
    }
  }

  const runAction = async (action: () => Promise<unknown>) => {
    setActionError('')
    try {
      await action()
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo completar la operación.')
    }
  }

  const handleVote = async (value: string) => {
    if (!currentParticipant || !room || !token) return
    if (room.status !== 'voting') return
    const newVote = currentParticipant.vote === value ? null : value
    await runAction(() => api.vote(roomCode, token, newVote))
  }

  const handleStartVoting = () => { if (token) void runAction(() => api.status(roomCode, token, 'voting')) }
  const handleReveal = () => { if (token) void runAction(() => api.status(roomCode, token, 'revealed')) }
  const handleReset = () => { if (token) void runAction(() => api.status(roomCode, token, 'voting')) }

  const handleLeave = async () => {
    setActionError('')
    try {
      await leave()
      navigate('/')
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo salir de la sala.')
    }
  }

  // ── Loading states ────────────────────────────────────────────────────────
  if (roomLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center text-2xl animate-pulse">🃏</div>
          <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-400 text-sm">Cargando sala…</span>
        </div>
      </div>
    )
  }

  if (roomError || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-4 bg-white/5 border border-white/10 rounded-3xl p-10 backdrop-blur-md">
          <p className="text-red-300 text-2xl font-bold">No se pudo cargar la sala</p>
          <p className="text-white/40 text-sm">
            {roomError || 'Sala no encontrada.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="rounded-xl bg-emerald-500 px-8 py-2.5 font-bold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    )
  }

  // ── Join modal (no participant yet) ───────────────────────────────────────
  if (token && !currentParticipant) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-400 text-sm">Conectando con la sala…</p>
        <button onClick={() => navigate('/')} className="text-white/50 hover:text-white text-sm">Volver al inicio</button>
      </div>
    )
  }

  if (!currentParticipant) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-slate-800/50 backdrop-blur-md rounded-3xl p-8 w-full max-w-sm shadow-2xl shadow-black/20 border border-white/10">
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl border border-white/10 bg-white/5 mb-4 text-3xl">🃏</div>
            <h2 className="text-xl font-bold text-white">Unirse a la sala</h2>
            <p className="text-slate-400 text-sm mt-1">{room.name}</p>
          </div>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label htmlFor="room-join-name" className="block text-xs font-semibold text-slate-300 mb-2">
                Tu nombre
              </label>
              <input
                id="room-join-name"
                type="text"
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                placeholder="ej: María Torres"
                className="w-full rounded-xl border border-slate-600/70 bg-slate-950/40 px-4 py-3 text-white placeholder-slate-500 transition-colors focus:border-emerald-400/70"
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
              className="w-full rounded-xl bg-emerald-500 px-4 py-3.5 font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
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
  const groupedSeats = participants.length > 8

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="relative border-b border-white/10 bg-slate-950/30 px-4 py-3 backdrop-blur-md sm:px-7">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Planning Poker</p>
            <h1 className="text-slate-100 font-bold text-base leading-tight truncate">{room.name}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs mt-1.5">
              <span className="text-slate-400">Código:</span>
              <span className="font-mono text-emerald-300 font-bold tracking-widest bg-white/5 border border-white/10 px-2 py-0.5 rounded-md">{room.code}</span>
              {isModerator && (
                <span className="border border-amber-300/20 bg-amber-300/10 text-amber-200 px-2 py-0.5 rounded-full text-xs font-semibold">
                  👑 Moderador
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-shrink-0 items-center gap-4">
            <span className="hidden items-center gap-2 text-xs text-slate-400 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {room.status === 'waiting' ? 'En espera' : room.status === 'voting' ? 'Votación en curso' : 'Resultados'}
            </span>
            <button
              onClick={handleLeave}
              className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-300"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {(!connected || actionError) && (
        <div role="alert" className="relative text-center text-sm text-amber-200 bg-amber-900/40 px-4 py-2">
          {actionError || 'Conexión interrumpida. Reconectando…'}
        </div>
      )}

      {/* Poker table area */}
      <div className="relative flex-1 flex items-center justify-center p-4 overflow-hidden">
        <div
          className="relative w-full max-w-3xl"
          style={{ height: groupedSeats ? 'clamp(180px, 24vh, 240px)' : 'clamp(300px, 45vh, 480px)' }}
        >
          <PokerTable
            participants={participants}
            currentParticipantId={currentParticipant?.id ?? ''}
            roomStatus={room.status}
            showSeats={!groupedSeats}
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

      {room.status === 'voting' && (
        <div className="relative pb-8 flex-shrink-0">
          <VotingCards
            currentVote={currentParticipant.vote}
            onVote={handleVote}
          />
        </div>
      )}

      {room.status === 'revealed' && (
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-6 flex-shrink-0">
          <ResultsPanel participants={participants} />
        </div>
      )}

      {groupedSeats && (
        <section className="mx-auto w-full max-w-3xl px-4 pb-6">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
            Participantes <span className="ml-1 text-slate-500">{participants.length}/15</span>
          </h2>
          <div className="grid grid-cols-3 gap-x-2 gap-y-5 rounded-2xl border border-white/10 bg-slate-800/40 px-3 py-5 min-[400px]:grid-cols-4 sm:grid-cols-5">
            {participants.map((participant) => (
              <ParticipantSeat
                key={participant.id}
                participant={participant}
                isCurrentUser={participant.id === currentParticipant.id}
                roomStatus={room.status}
                grouped
              />
            ))}
          </div>
        </section>
      )}

    </div>
  )
}
