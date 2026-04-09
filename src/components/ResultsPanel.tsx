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

/** Returns the vote value(s) with the highest count. */
function calcMode(distribution: Record<string, number>): string[] {
  const max = Math.max(...Object.values(distribution))
  return Object.entries(distribution)
    .filter(([, count]) => count === max)
    .map(([v]) => v)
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
  const modeValues = validVotes.length > 0 ? calcMode(distribution) : []
  const isTie = modeValues.length > 1

  return (
    <div className="bg-white/5 backdrop-blur-md rounded-3xl p-5 border border-white/10 shadow-2xl">
      <h3 className="text-white/50 font-bold text-center mb-4 text-xs uppercase tracking-widest">
        Resultados de la votación
      </h3>

      {/* ── VALOR GANADOR (hero) ────────────────────────────────────── */}
      {modeValues.length > 0 && (
        <div className="flex flex-col items-center mb-5">
          <p className="text-white/40 text-xs uppercase tracking-widest mb-2">
            {isTie ? 'Empate — valores más votados' : 'Valor más votado'}
          </p>
          <div className="flex gap-3 justify-center">
            {modeValues.map((v) => (
              <div key={v} className="relative flex flex-col items-center">
                {/* Glow ring */}
                <div className="absolute inset-0 rounded-2xl bg-emerald-400/20 blur-md scale-110" />
                {/* Card */}
                <div
                  className="relative z-10 rounded-2xl border-2 border-emerald-300/80 bg-gradient-to-br from-white to-emerald-50 flex items-center justify-center shadow-2xl shadow-emerald-600/40"
                  style={{ width: '4rem', height: '5.5rem' }}
                >
                  <span className="text-emerald-800 font-black" style={{ fontSize: '2rem', lineHeight: 1 }}>{v}</span>
                </div>
                {/* Crown badge */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-lg z-20 drop-shadow">👑</div>
                {/* Vote count pill */}
                <div className="mt-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold px-3 py-0.5 rounded-full">
                  {distribution[v]} {distribution[v] === 1 ? 'voto' : 'votos'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── PROMEDIO + ACUERDO ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Average */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
          <p className="text-white/40 text-xs mb-1 uppercase tracking-wider">Promedio</p>
          <p className="text-3xl font-extrabold bg-gradient-to-br from-emerald-300 to-teal-300 bg-clip-text text-transparent">
            {average !== null ? average.toFixed(1) : '—'}
          </p>
          <div className="mt-1.5 space-y-0.5">
            <p className="text-white/30 text-xs">
              {validVotes.length} de {participants.length} votaron
            </p>
            {specialVotes.length > 0 && (
              <p className="text-white/25 text-xs">
                especial: {specialVotes.map((p) => p.vote).join(', ')}
              </p>
            )}
            {noVoteCount > 0 && (
              <p className="text-amber-400/60 text-xs">{noVoteCount} sin votar</p>
            )}
          </div>
        </div>

        {/* Consensus */}
        <div className={`bg-gradient-to-br ${consensus.gradient} border border-white/10 rounded-2xl p-4 text-center`}>
          <p className="text-white/40 text-xs mb-1 uppercase tracking-wider">Acuerdo</p>
          <p className={`text-2xl font-extrabold ${consensus.textClass}`}>{consensus.icon}</p>
          <p className={`text-sm font-bold ${consensus.textClass} mt-0.5`}>{consensus.label}</p>
          <p className="text-white/30 text-xs mt-1">{consensus.description}</p>
        </div>
      </div>

      {/* ── DISTRIBUCIÓN ────────────────────────────────────────────── */}
      {sortedEntries.length > 0 && (
        <div>
          <p className="text-white/30 text-xs mb-3 text-center uppercase tracking-wider">Distribución de votos</p>
          <div className="flex items-end justify-center gap-2">
            {sortedEntries.map(([vote, count]) => {
              const heightPx = Math.round((count / maxCount) * 60) + 10
              const isWinner = modeValues.includes(vote)
              return (
                <div key={vote} className="flex flex-col items-center gap-1">
                  {/* Count label */}
                  <span className={`text-xs font-bold ${isWinner ? 'text-emerald-300' : 'text-white/30'}`}>
                    ×{count}
                  </span>
                  {/* Bar */}
                  <div
                    className={`rounded-t-xl transition-all relative ${
                      isWinner
                        ? 'bg-gradient-to-t from-emerald-700 to-teal-300 shadow-lg shadow-emerald-500/30'
                        : 'bg-white/10'
                    }`}
                    style={{ width: isWinner ? '2.75rem' : '2.25rem', height: `${heightPx}px` }}
                  />
                  {/* Vote label card */}
                  <div
                    className={`rounded-lg border flex items-center justify-center font-black transition-all ${
                      isWinner
                        ? 'bg-gradient-to-br from-white to-emerald-50 border-emerald-300/80 text-emerald-800 w-11 h-8 text-base shadow-md'
                        : 'bg-white/5 border-white/10 text-white/50 w-9 h-7 text-sm'
                    }`}
                  >
                    {vote}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

