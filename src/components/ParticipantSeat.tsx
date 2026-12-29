import type { Participant, RoomStatus } from '../types'

interface Props {
  participant: Participant
  isCurrentUser: boolean
  roomStatus: RoomStatus
  grouped?: boolean
}

export default function ParticipantSeat({ participant, isCurrentUser, roomStatus, grouped = false }: Props) {
  const hasVoted = participant.vote !== null && participant.vote !== ''
  const isRevealed = roomStatus === 'revealed'
  const isVoting = roomStatus === 'voting'

  // Card appearance
  const cardStyle = (() => {
    if (isRevealed && hasVoted) {
      return {
        className: 'bg-slate-100 text-slate-800 border-white shadow-lg shadow-black/20 scale-110',
        text: participant.vote,
      }
    }
    if (isVoting && hasVoted) {
      return {
        className: 'bg-emerald-700 border-emerald-400/40 text-transparent shadow-md shadow-black/20',
        text: '✓',
      }
    }
    return {
      className: 'bg-slate-900/70 border-white/15 text-slate-500',
      text: '·',
    }
  })()

  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-1.5 transition-all duration-300 ${
        isCurrentUser ? 'scale-110' : ''
      }`}
    >
      {/* Vote card */}
      <div
        className={`
          rounded-lg border-2 flex items-center justify-center
          font-black transition-all duration-300
          ${cardStyle.className}
        `}
        style={{ width: '2.25rem', height: '3.25rem' }}
      >
        {isVoting && hasVoted ? (
          <span className="text-white/80 text-base">✓</span>
        ) : isRevealed && hasVoted ? (
          <span
            className="text-slate-800 leading-none select-none"
            style={{ fontSize: participant.vote && participant.vote.length > 2 ? '0.75rem' : '1.1rem' }}
          >
            {participant.vote}
          </span>
        ) : (
          <span className="text-slate-500 text-base">·</span>
        )}
      </div>

      {/* Name badge */}
      <div
        className={`
          text-xs font-semibold px-2 py-0.5 rounded-full truncate
          text-center leading-tight transition-all
          ${grouped ? 'max-w-full' : 'max-w-[88px]'}
          ${isCurrentUser
            ? 'bg-slate-700 text-white ring-1 ring-emerald-400/50 shadow-sm'
            : 'bg-slate-800 text-slate-300 border border-white/10'
          }
        `}
        title={participant.name}
      >
        {participant.name}{participant.is_moderator ? ' 👑' : ''}
      </div>
    </div>
  )
}

