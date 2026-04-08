import type { Participant, RoomStatus } from '../types'

interface Props {
  roomStatus: RoomStatus
  isModerator: boolean
  participants: Participant[]
  onStartVoting: () => void
  onReveal: () => void
  onReset: () => void
}

export default function ControlPanel({
  roomStatus,
  isModerator,
  participants,
  onStartVoting,
  onReveal,
  onReset,
}: Props) {
  const votedCount = participants.filter((p) => p.vote !== null && p.vote !== '').length
  const totalCount = participants.length
  const allVoted = votedCount === totalCount && totalCount > 0

  if (!isModerator) {
    return (
      <div className="text-center pointer-events-none">
        {roomStatus === 'waiting' && (
          <p className="text-emerald-700/70 text-xs font-medium bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm">
            Esperando al moderador…
          </p>
        )}
        {roomStatus === 'voting' && (
          <div className="flex flex-col items-center gap-0.5 bg-black/30 px-4 py-2 rounded-full backdrop-blur-sm">
            <p className="text-emerald-300 text-base font-bold leading-none">
              {votedCount}<span className="text-emerald-600/70 font-normal text-sm">/{totalCount}</span>
            </p>
            <p className="text-emerald-600/60 text-xs">votos</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {roomStatus === 'waiting' && (
        <button
          onClick={onStartVoting}
          disabled={totalCount === 0}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-500 text-white font-bold px-6 py-2.5 rounded-2xl shadow-xl shadow-emerald-900/50 transition-all hover:scale-105 hover:shadow-emerald-800/60 active:scale-95 text-sm whitespace-nowrap border border-emerald-400/20"
        >
          🃏 Iniciar votación
        </button>
      )}

      {roomStatus === 'voting' && (
        <>
          <div className="text-center bg-black/30 backdrop-blur-sm px-4 py-1.5 rounded-full mb-0.5">
            <span className="text-emerald-300 text-lg font-bold">{votedCount}</span>
            <span className="text-emerald-600/60 text-sm">/{totalCount}</span>
            {allVoted && (
              <p className="text-emerald-400 text-xs mt-0.5">¡Todos votaron!</p>
            )}
          </div>
          <button
            onClick={onReveal}
            className={`
              font-bold px-6 py-2.5 rounded-2xl shadow-xl transition-all text-sm whitespace-nowrap
              hover:scale-105 active:scale-95 border
              ${allVoted
                ? 'bg-gradient-to-r from-yellow-400 to-amber-400 hover:from-yellow-300 hover:to-amber-300 text-gray-900 shadow-yellow-700/40 border-yellow-300/30 animate-pulse'
                : 'bg-white/10 hover:bg-white/20 text-white border-white/10 shadow-black/30'
              }
            `}
          >
            👁 Revelar votos
          </button>
        </>
      )}

      {roomStatus === 'revealed' && (
        <button
          onClick={onReset}
          className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white font-bold px-6 py-2.5 rounded-2xl shadow-xl shadow-blue-900/40 transition-all hover:scale-105 active:scale-95 text-sm whitespace-nowrap border border-blue-400/20"
        >
          🔄 Nueva votación
        </button>
      )}
    </div>
  )
}

