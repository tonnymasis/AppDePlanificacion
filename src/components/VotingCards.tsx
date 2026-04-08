// Standard Planning Poker card values (½ removed for cleaner UX)
const CARD_VALUES = ['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕']

interface Props {
  currentVote: string | null
  onVote: (value: string) => void
}

export default function VotingCards({ currentVote, onVote }: Props) {
  return (
    <div className="px-4">
      <p className="text-center text-white/30 text-xs mb-3 uppercase tracking-widest">
        Selecciona tu estimación
      </p>
      <div className="flex gap-2 justify-center flex-wrap">
        {CARD_VALUES.map((value) => {
          const isSelected = currentVote === value
          return (
            <button
              key={value}
              onClick={() => onVote(value)}
              className={`
                flex-shrink-0 rounded-2xl border-2 font-bold text-base
                transition-all duration-200 ease-out
                active:scale-95
                ${isSelected
                  ? 'bg-gradient-to-br from-emerald-400 to-teal-500 border-emerald-300/60 text-white scale-115 -translate-y-3 shadow-2xl shadow-emerald-600/50'
                  : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:border-emerald-400/40 hover:text-white hover:scale-105 hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-900/40'
                }
              `}
              style={{
                width: '2.75rem',
                height: '3.75rem',
                transform: isSelected ? 'scale(1.1) translateY(-12px)' : undefined,
              }}
              title={`Votar ${value}`}
            >
              {value}
            </button>
          )
        })}
      </div>
    </div>
  )
}
