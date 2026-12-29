import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError, getSessionToken, removeSessionToken, setSessionToken } from '../lib/api'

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

    try {
      const { code, token } = await api.create(roomName.trim(), createName.trim())
      setSessionToken(code, token)
      navigate(`/room/${code}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Error al crear la sala.')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roomCode.trim() || !joinName.trim()) return
    setLoading(true)
    setError('')

    const code = roomCode.trim().toUpperCase()

    try {
      const existingToken = getSessionToken(code)
      if (existingToken) {
        try {
          await api.session(code, existingToken)
          navigate(`/room/${code}`)
          return
        } catch (cause) {
          if (!(cause instanceof ApiError) || cause.status !== 401) throw cause
          removeSessionToken(code)
        }
      }

      const { token } = await api.join(code, joinName.trim())
      setSessionToken(code, token)
      navigate(`/room/${code}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Error al unirse a la sala.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-6">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-emerald-400/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-5">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 shadow-xl shadow-black/20 mb-3 text-2xl select-none">
            🃏
          </div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-400/80">TechTitans · Estimación en equipo</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-50 mb-1">
            Planning Poker
          </h1>
          <p className="text-slate-400 text-sm">
            Una mejor forma de estimar, juntos.
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-800/50 p-5 shadow-2xl shadow-black/20 backdrop-blur-md sm:px-7">
          <div className="flex rounded-xl overflow-hidden mb-5 p-1 bg-slate-950/50 border border-white/5">
            <button
              onClick={() => { setActiveTab('create'); setError('') }}
              className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 ${
                activeTab === 'create'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Crear sala
            </button>
            <button
              onClick={() => { setActiveTab('join'); setError('') }}
              className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 ${
                activeTab === 'join'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Unirse a sala
            </button>
          </div>

          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-100">{activeTab === 'create' ? 'Crea tu sala' : 'Únete a una sala'}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              {activeTab === 'create' ? 'Prepara una mesa y comparte el código con tu equipo.' : 'Ingresa el código que compartió tu equipo.'}
            </p>
          </div>
          {activeTab === 'create' ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label htmlFor="room-name" className="block text-xs font-semibold text-slate-300 mb-2">
                  Nombre de la sala
                </label>
                <input
                  id="room-name"
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="ej: Sprint 23 – User Stories"
                  className="w-full rounded-xl border border-slate-600/70 bg-slate-950/40 px-4 py-3 text-white placeholder-slate-500 transition-colors focus:border-emerald-400/70"
                  maxLength={80}
                  required
                />
              </div>
              <div>
                <label htmlFor="create-name" className="block text-xs font-semibold text-slate-300 mb-2">
                  Tu nombre
                </label>
                <input
                  id="create-name"
                  type="text"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="ej: Carlos López"
                  className="w-full rounded-xl border border-slate-600/70 bg-slate-950/40 px-4 py-3 text-white placeholder-slate-500 transition-colors focus:border-emerald-400/70"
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
                className="w-full rounded-xl bg-emerald-500 px-4 py-3.5 font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
              >
                {loading ? 'Creando sala…' : '✦ Crear sala'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label htmlFor="room-code" className="block text-xs font-semibold text-slate-300 mb-2">
                  Código de sala
                </label>
                <input
                  id="room-code"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  className="w-full rounded-xl border border-slate-600/70 bg-slate-950/40 px-4 py-3 text-center font-mono text-2xl tracking-[0.4em] text-white placeholder-slate-500 placeholder:font-sans placeholder:text-sm placeholder:tracking-normal transition-colors focus:border-emerald-400/70"
                  maxLength={6}
                  autoCapitalize="characters"
                  required
                />
              </div>
              <div>
                <label htmlFor="join-name" className="block text-xs font-semibold text-slate-300 mb-2">
                  Tu nombre
                </label>
                <input
                  id="join-name"
                  type="text"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="ej: Ana García"
                  className="w-full rounded-xl border border-slate-600/70 bg-slate-950/40 px-4 py-3 text-white placeholder-slate-500 transition-colors focus:border-emerald-400/70"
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
                className="w-full rounded-xl bg-emerald-500 px-4 py-3.5 font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
              >
                {loading ? 'Uniéndose…' : '→ Unirse a sala'}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-slate-500 text-xs mt-5">
          Planning Poker EPF · Sin costo · Powered by BitPhantom · Hecho con ❤️ por TechTitans
        </p>
      </div>
    </div>
  )
}
