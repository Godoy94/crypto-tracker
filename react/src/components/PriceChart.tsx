import { buildChart, formatPercent, formatPrice, trend, type PricePoint } from '../lib/crypto'

const WIDTH = 600
const HEIGHT = 220

export function PriceChart({ points }: { points: PricePoint[] }) {
  const chart = buildChart(points, WIDTH, HEIGHT)
  if (!chart) return <p className="text-sm text-slate-500">Sem dados suficientes para o gráfico.</p>

  const color = trend(chart.changePct) === 'down' ? '#dc2626' : '#059669'
  const summary = `Preço nos últimos 7 dias: variação de ${formatPercent(chart.changePct)}, mínimo de ${formatPrice(chart.min)} e máximo de ${formatPrice(chart.max)}.`

  return (
    <figure className="flex flex-col gap-2">
      <div className="flex justify-between text-xs text-slate-500">
        <span>Máx.: {formatPrice(chart.max)}</span>
        <span>7 dias</span>
      </div>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-56 w-full" role="img" aria-label={summary} preserveAspectRatio="none" data-testid="chart">
        <defs>
          <linearGradient id="area-gradiente" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={chart.area} fill="url(#area-gradiente)" />
        <path d={chart.line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="flex justify-between text-xs text-slate-500">
        <span>Mín.: {formatPrice(chart.min)}</span>
        <span>Variação: {formatPercent(chart.changePct)}</span>
      </figcaption>
    </figure>
  )
}
