import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export default function Home() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create')

  // Create form state
  const [roomName, setRoomName] = useState('')
  const [createName, setCreateName] = useState('')

  // Join form state
  const [roomCode, setRoomCode] = useState('')
  const [joinName, setJoinName] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roomName.trim() || !createName.trim()) return
    setLoading(true)
    setError('')

    const code = generateRoomCode()

    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .insert({ code, name: roomName.trim(), status: 'waiting' })
      .select()
      .single()

    if (roomError || !room) {
      setError('Error al crear la sala. Intenta de nuevo.')
      setLoading(false)
      return
    }

    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .insert({
        room_id: room.id,
        name: createName.trim(),
        is_moderator: true,
        session_id: crypto.randomUUID(),
      })
      .select()
      .single()

    if (participantError || !participant) {
      setError('Error al unirse a la sala.')
      setLoading(false)
      return
    }

    sessionStorage.setItem(`participant_${code}`, participant.id)
    navigate(`/room/${code}`)
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roomCode.trim() || !joinName.trim()) return
    setLoading(true)
    setError('')

    const code = roomCode.trim().toUpperCase()

    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', code)
      .single()

    if (roomError || !room) {
      setError('Sala no encontrada. Verifica el código.')
      setLoading(false)
      return
    }

    // Check if already joined in this session
    const existingId = sessionStorage.getItem(`participant_${code}`)
    if (existingId) {
      const { data: existing } = await supabase
        .from('participants')
        .select('id')
        .eq('id', existingId)
        .single()

      if (existing) {
        navigate(`/room/${code}`)
        return
      }
    }

    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .insert({
        room_id: room.id,
        name: joinName.trim(),
        is_moderator: false,
        session_id: crypto.randomUUID(),
      })
      .select()
      .single()

    if (participantError || !participant) {
      setError('Error al unirse a la sala.')
      setLoading(false)
      return
    }

    sessionStorage.setItem(`participant_${code}`, participant.id)
    navigate(`/room/${code}`)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-green-400/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo / Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-2xl shadow-emerald-900/60 mb-5 text-4xl select-none">
            🃏
          </div>
          <h1 className="text-4xl font-extrabold mb-2 bg-gradient-to-r from-emerald-300 via-green-200 to-teal-300 bg-clip-text text-transparent drop-shadow">
            Planning Poker
          </h1>
          <p className="text-emerald-300/60 text-sm font-medium tracking-wide">
            Estimación colaborativa · TechTitans
          </p>
        </div>

        {/* Tabs */}
        <div className="flex rounded-2xl overflow-hidden mb-5 p-1 bg-white/5 border border-white/10 backdrop-blur-sm">
          <button
            onClick={() => { setActiveTab('create'); setError('') }}
            className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
              activeTab === 'create'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-900/50'
                : 'text-emerald-300/60 hover:text-emerald-200'
            }`}
          >
            Crear sala
          </button>
          <button
            onClick={() => { setActiveTab('join'); setError('') }}
            className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
              activeTab === 'join'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-900/50'
                : 'text-emerald-300/60 hover:text-emerald-200'
            }`}
          >
            Unirse a sala
          </button>
        </div>

        {/* Form Card */}
        <div className="bg-white/5 backdrop-blur-md rounded-3xl p-7 shadow-2xl border border-white/10">
          {activeTab === 'create' ? (
            <form onSubmit={handleCreate} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-emerald-300/80 mb-2 uppercase tracking-widest">
                  Nombre de la sala
                </label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="ej: Sprint 23 – User Stories"
                  className="w-full bg-white/5 text-white rounded-xl px-4 py-3 border border-white/10 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 focus:outline-none placeholder-white/20 transition-all"
                  maxLength={80}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-300/80 mb-2 uppercase tracking-widest">
                  Tu nombre
                </label>
                <input
                  type="text"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="ej: Carlos López"
                  className="w-full bg-white/5 text-white rounded-xl px-4 py-3 border border-white/10 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 focus:outline-none placeholder-white/20 transition-all"
                  maxLength={40}
                  required
                />
              </div>
              {error && (
                <p className="text-red-300 text-sm bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-xl">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:from-gray-600 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-emerald-900/60 hover:-translate-y-0.5 active:translate-y-0"
              >
                {loading ? 'Creando sala…' : '✦ Crear sala'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoin} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-emerald-300/80 mb-2 uppercase tracking-widest">
                  Código de sala
                </label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  className="w-full bg-white/5 text-white rounded-xl px-4 py-3 border border-white/10 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 focus:outline-none font-mono text-2xl tracking-[0.4em] text-center placeholder-white/20 placeholder:font-sans placeholder:text-sm placeholder:tracking-normal transition-all"
                  maxLength={6}
                  autoCapitalize="characters"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-300/80 mb-2 uppercase tracking-widest">
                  Tu nombre
                </label>
                <input
                  type="text"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="ej: Ana García"
                  className="w-full bg-white/5 text-white rounded-xl px-4 py-3 border border-white/10 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 focus:outline-none placeholder-white/20 transition-all"
                  maxLength={40}
                  required
                />
              </div>
              {error && (
                <p className="text-red-300 text-sm bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-xl">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:from-gray-600 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-emerald-900/60 hover:-translate-y-0.5 active:translate-y-0"
              >
                {loading ? 'Uniéndose…' : '→ Unirse a sala'}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-white/20 text-xs mt-7 tracking-wide">
          Planning Poker EPF · Sin costo · Powered by BitPhantom · Hecho con ❤️ por TechTitans
        </p>
      </div>
    </div>
  )
}
