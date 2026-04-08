import type { Participant } from '../types'

interface Props {
  participants: Participant[]
}

type ConsensusLevel = 'alto' | 'medio' | 'bajo'

interface Consensus {
  level: ConsensusLevel
  label: string
  description: string
  gradient: string
  textClass: string
  icon: string
}

function calcConsensus(numericVotes: number[]): Consensus {
  if (numericVotes.length === 0) {
    return { level: 'bajo', label: 'Sin datos', description: '—', gradient: 'from-gray-800 to-gray-700', textClass: 'text-gray-400', icon: '—' }
  }
  const range = Math.max(...numericVotes) - Math.min(...numericVotes)
  if (range <= 2) {
    return { level: 'alto', label: 'Consenso alto', description: 'El equipo está alineado.', gradient: 'from-emerald-900/70 to-teal-900/70', textClass: 'text-emerald-300', icon: '✓' }
  }
  if (range <= 5) {
    return { level: 'medio', label: 'Consenso medio', description: 'Diferencias moderadas.', gradient: 'from-yellow-900/60 to-amber-900/60', textClass: 'text-yellow-300', icon: '~' }
  }
  return { level: 'bajo', label: 'Consenso bajo', description: 'Discutir antes de estimar.', gradient: 'from-red-900/60 to-rose-900/60', textClass: 'text-red-300', icon: '✗' }
}

export default function ResultsPanel({ participants }: Props) {
  const validVotes = participants.filter((p) => p.vote !== null && p.vote !== '')
  const numericVotes = validVotes.filter((p) => !isNaN(Number(p.vote))).map((p) => Number(p.vote!))
  const specialVotes = validVotes.filter((p) => isNaN(Number(p.vote)))
  const noVoteCount = participants.length - validVotes.length

  const average = numericVotes.length > 0
    ? numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length
    : null

  const consensus = calcConsensus(numericVotes)

  const distribution: Record<string, number> = {}
  validVotes.forEach((p) => { distribution[p.vote!] = (distribution[p.vote!] || 0) + 1 })

  const sortedEntries = Object.entries(distribution).sort(([a], [b]) => {
    const na = Number(a), nb = Number(b)
    if (!isNaN(na) && !isNaN(nb)) return na - nb
    if (!isNaN(na)) return -1
    if (!isNaN(nb)) return 1
    return a.localeCompare(b)
  })

  const maxCount = Math.max(...Object.values(distribution), 1)

  return (
    <div className="bg-white/5 backdrop-blur-md rounded-3xl p-5 border border-white/10 shadow-2xl">
      <h3 className="text-white/80 font-bold text-center mb-4 text-xs uppercase tracking-widest">
        Resultados de la votación
      </h3>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Average */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
          <p className="text-white/40 text-xs mb-1 uppercase tracking-wider">Promedio</p>
          <p className="text-white text-4xl font-extrabold bg-gradient-to-br from-emerald-300 to-teal-300 bg-clip-text text-transparent">
            {average !== null ? average.toFixed(1) : '—'}
          </p>
          {specialVotes.length > 0 && (
            <p className="text-white/30 text-xs mt-1.5">
              +{specialVotes.length} especial: {specialVotes.map((p) => p.vote).join(', ')}
            </p>
          )}
          {noVoteCount > 0 && (
            <p className="text-white/20 text-xs mt-0.5">{noVoteCount} sin votar</p>
          )}
        </div>

        {/* Consensus indicator */}
        <div className={`bg-gradient-to-br ${consensus.gradient} border border-white/10 rounded-2xl p-4 text-center`}>
          <p className="text-white/40 text-xs mb-1 uppercase tracking-wider">Acuerdo</p>
          <p className={`text-2xl font-extrabold ${consensus.textClass}`}>{consensus.icon}</p>
          <p className={`text-sm font-bold ${consensus.textClass} mt-0.5`}>{consensus.label}</p>
          <p className="text-white/30 text-xs mt-1">{consensus.description}</p>
        </div>
      </div>

      {/* Distribution bar chart */}
      {sortedEntries.length > 0 && (
        <div className="mt-2">
          <p className="text-white/30 text-xs mb-3 text-center uppercase tracking-wider">Distribución</p>
          <div className="flex items-end justify-center gap-3">
            {sortedEntries.map(([vote, count]) => {
              const heightPx = Math.round((count / maxCount) * 52) + 8
              const isMost = count === maxCount
              return (
                <div key={vote} className="flex flex-col items-center gap-1">
                  <span className={`text-xs font-semibold ${isMost ? 'text-emerald-300' : 'text-white/40'}`}>×{count}</span>
                  <div
                    className={`w-9 rounded-t-lg transition-all ${
                      isMost
                        ? 'bg-gradient-to-t from-emerald-600 to-teal-400'
                        : 'bg-white/15'
                    }`}
                    style={{ height: `${heightPx}px` }}
                  />
                  <span className={`text-xs font-bold ${isMost ? 'text-emerald-300' : 'text-white/60'}`}>{vote}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

