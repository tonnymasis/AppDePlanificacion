import type { Participant, RoomStatus } from '../types'
import ParticipantSeat from './ParticipantSeat'

interface Props {
  participants: Participant[]
  currentParticipantId: string
  roomStatus: RoomStatus
  showSeats: boolean
}

/**
 * Renders the felt table and positions participants in an ellipse around it.
 */
export default function PokerTable({ participants, currentParticipantId, roomStatus, showSeats }: Props) {
  const count = participants.length

  /**
   * Returns percentage-based coordinates for positioning seat i of n seats
   * in an ellipse centered at (50%, 50%).
   */
  const getSeatPosition = (index: number, total: number) => {
    // Start at top (-π/2), go clockwise
    const angle = (2 * Math.PI * index) / Math.max(total, 1) - Math.PI / 2
    const rx = 38 // horizontal radius %
    const ry = 37 // vertical radius %
    return {
      left: `${50 + rx * Math.cos(angle)}%`,
      top: `${50 + ry * Math.sin(angle)}%`,
    }
  }

  return (
    <div className="relative w-full h-full select-none">
      <div
        className="absolute rounded-full"
        style={{
          inset: '11%',
          background: 'rgba(0, 0, 0, 0.25)',
          filter: 'blur(18px)',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          inset: '12%',
          background: 'linear-gradient(135deg, #53676a 0%, #324446 50%, #26373a 100%)',
          padding: '2px',
        }}
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background: 'radial-gradient(ellipse at 40% 30%, #2c3c3e 0%, #1c292d 65%, #152024 100%)',
          }}
        />
      </div>
      <div
        className="absolute rounded-full"
        style={{
          inset: '14.5%',
          border: '1px solid rgba(148, 185, 175, 0.12)',
        }}
      />

      {/* Participant seats */}
      {showSeats && participants.map((participant, index) => {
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
          <p className="text-slate-400 text-sm">Esperando participantes…</p>
        </div>
      )}
    </div>
  )
}
