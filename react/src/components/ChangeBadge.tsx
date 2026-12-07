import { formatPercent, trend } from '../lib/crypto'

const styles = {
  up: 'bg-emerald-100 text-emerald-800',
  down: 'bg-red-100 text-red-800',
  flat: 'bg-slate-100 text-slate-600',
}
const arrows = { up: '▲', down: '▼', flat: '•' }

export function ChangeBadge({ value, label }: { value: number | null; label?: string }) {
  const t = trend(value)
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${styles[t]}`}>
      <span aria-hidden="true">{arrows[t]}</span>
      {label && <span className="sr-only">{label}: </span>}
      {formatPercent(value)}
    </span>
  )
}
