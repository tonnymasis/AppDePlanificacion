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
          <p className="text-slate-300 text-xs font-medium bg-slate-950/40 px-3 py-1.5 rounded-full backdrop-blur-sm">
            Esperando al moderador…
          </p>
        )}
        {roomStatus === 'voting' && (
          <div className="flex flex-col items-center gap-0.5 bg-slate-950/40 px-4 py-2 rounded-full backdrop-blur-sm">
            <p className="text-slate-100 text-base font-bold leading-none">
              {votedCount}<span className="text-slate-400 font-normal text-sm">/{totalCount}</span>
            </p>
            <p className="text-slate-400 text-xs">votos</p>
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
          className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-black/20 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
        >
          🃏 Iniciar votación
        </button>
      )}

      {roomStatus === 'voting' && (
        <>
          <div className="text-center bg-slate-950/40 backdrop-blur-sm px-4 py-1.5 rounded-full mb-0.5">
            <span className="text-slate-100 text-lg font-bold">{votedCount}</span>
            <span className="text-slate-400 text-sm">/{totalCount}</span>
            {allVoted && (
              <p className="text-emerald-400 text-xs mt-0.5">¡Todos votaron!</p>
            )}
          </div>
          <button
            onClick={onReveal}
            className={`
              font-bold px-6 py-3 rounded-xl shadow-lg shadow-black/20 transition-colors text-sm whitespace-nowrap border
              ${allVoted
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400/30'
                : 'bg-slate-700 hover:bg-slate-600 text-white border-white/10'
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
          className="rounded-xl border border-white/15 bg-slate-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-black/20 transition-colors hover:bg-slate-600"
        >
          🔄 Nueva votación
        </button>
      )}
    </div>
  )
}

