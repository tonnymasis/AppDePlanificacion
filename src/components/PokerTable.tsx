import type { Participant, RoomStatus } from '../types'
import ParticipantSeat from './ParticipantSeat'

interface Props {
  participants: Participant[]
  currentParticipantId: string
  roomStatus: RoomStatus
}

/**
 * Renders the felt table and positions participants in an ellipse around it.
 */
export default function PokerTable({ participants, currentParticipantId, roomStatus }: Props) {
  const count = participants.length

  /**
   * Returns percentage-based coordinates for positioning seat i of n seats
   * in an ellipse centered at (50%, 50%).
   */
  const getSeatPosition = (index: number, total: number) => {
    // Start at top (-π/2), go clockwise
    const angle = (2 * Math.PI * index) / Math.max(total, 1) - Math.PI / 2
    const rx = 43 // horizontal radius %
    const ry = 37 // vertical radius %
    return {
      left: `${50 + rx * Math.cos(angle)}%`,
      top: `${50 + ry * Math.sin(angle)}%`,
    }
  }

  return (
    <div className="relative w-full h-full select-none">
      {/* Outer glow ring */}
      <div
        className="absolute rounded-full"
        style={{
          inset: '11%',
          background: 'radial-gradient(ellipse at center, transparent 60%, rgba(52,211,153,0.12) 100%)',
          filter: 'blur(8px)',
        }}
      />
      {/* Table border gradient */}
      <div
        className="absolute rounded-full"
        style={{
          inset: '12%',
          background: 'linear-gradient(135deg, #34d399 0%, #0d9488 50%, #059669 100%)',
          padding: '3px',
        }}
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background: 'radial-gradient(ellipse at 40% 35%, #1a5c45 0%, #0d3d2c 60%, #082819 100%)',
          }}
        />
      </div>
      {/* Inner felt shine */}
      <div
        className="absolute rounded-full"
        style={{
          inset: '14.5%',
          background: 'radial-gradient(ellipse at 40% 30%, rgba(52,211,153,0.07) 0%, transparent 65%)',
        }}
      />

      {/* Participant seats */}
      {participants.map((participant, index) => {
        const position = getSeatPosition(index, count)
        return (
          <div
            key={participant.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
            style={position}
          >
            <ParticipantSeat
              participant={participant}
              isCurrentUser={participant.id === currentParticipantId}
              roomStatus={roomStatus}
            />
          </div>
        )
      })}

      {/* Empty state */}
      {count === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-emerald-600/50 text-sm">Esperando participantes…</p>
        </div>
      )}
    </div>
  )
}
