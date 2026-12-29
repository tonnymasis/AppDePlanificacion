// Standard Planning Poker card values (½ removed for cleaner UX)
const CARD_VALUES = ['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕']

interface Props {
  currentVote: string | null
  onVote: (value: string) => void
}

export default function VotingCards({ currentVote, onVote }: Props) {
  return (
    <div className="px-4">
      <p className="text-center text-slate-400 text-xs mb-4 uppercase tracking-widest">
        Selecciona tu estimación
      </p>
      <div className="flex gap-2 justify-center flex-wrap">
        {CARD_VALUES.map((value) => {
          const isSelected = currentVote === value
          return (
            <button
              key={value}
              onClick={() => onVote(value)}
              aria-pressed={isSelected}
              className={`
                flex-shrink-0 rounded-xl border-2 font-bold text-base
                transition-all duration-200 ease-out
                active:scale-95
                ${isSelected
                  ? 'bg-emerald-500 border-emerald-300/70 text-slate-950 shadow-lg shadow-black/20'
                  : 'bg-slate-800 border-slate-600/70 text-slate-200 hover:bg-slate-700 hover:border-emerald-400/50 hover:text-white hover:-translate-y-1'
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
