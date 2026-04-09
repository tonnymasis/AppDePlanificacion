import type { Participant, RoomStatus } from '../types'

interface Props {
  participant: Participant
  isCurrentUser: boolean
  roomStatus: RoomStatus
}

export default function ParticipantSeat({ participant, isCurrentUser, roomStatus }: Props) {
  const hasVoted = participant.vote !== null && participant.vote !== ''
  const isRevealed = roomStatus === 'revealed'
  const isVoting = roomStatus === 'voting'

  // Card appearance
  const cardStyle = (() => {
    if (isRevealed && hasVoted) {
      return {
        className: 'bg-gradient-to-br from-white to-emerald-50 text-emerald-900 border-emerald-300 shadow-emerald-400/40 shadow-xl scale-110',
        text: participant.vote,
      }
    }
    if (isVoting && hasVoted) {
      return {
        className: 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-400/60 text-transparent shadow-emerald-700/30 shadow-md',
        text: '✓',
      }
    }
    return {
      className: 'bg-white/5 border-white/10 text-white/20',
      text: '·',
    }
  })()

  return (
    <div
      className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${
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
            className="text-emerald-900 leading-none select-none"
            style={{ fontSize: participant.vote && participant.vote.length > 2 ? '0.75rem' : '1.1rem' }}
          >
            {participant.vote}
          </span>
        ) : (
          <span className="text-white/20 text-base">·</span>
        )}
      </div>

      {/* Name badge */}
      <div
        className={`
          text-xs font-semibold px-2 py-0.5 rounded-full max-w-[88px] truncate
          text-center leading-tight transition-all
          ${isCurrentUser
            ? 'bg-gradient-to-r from-emerald-500/80 to-teal-500/80 text-white ring-1 ring-emerald-300/50 shadow-sm'
            : 'bg-white/10 text-white/70 border border-white/10'
          }
        `}
        title={participant.name}
      >
        {participant.name}{participant.is_moderator ? ' 👑' : ''}
      </div>
    </div>
  )
}

