import { useEffect, useRef } from 'react'
import type { CoinData } from '../api/coingecko'
import { formatCompact, formatPrice, formatSupply } from '../lib/crypto'
import { ChangeBadge } from './ChangeBadge'
import { FavoriteStar } from './FavoriteStar'
import { PriceChart } from './PriceChart'

interface Props {
  data: CoinData
  favorite: boolean
  onToggleFavorite: () => void
  onBack: () => void
}

export function CoinDetailView({ data, favorite, onToggleFavorite, onBack }: Props) {
  const { detail, points } = data
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [detail.id])

  const stats = [
    ['Valor de mercado', formatCompact(detail.marketCap)],
    ['Volume em 24h', formatCompact(detail.volume)],
    ['Máxima em 24h', formatPrice(detail.high24h)],
    ['Mínima em 24h', formatPrice(detail.low24h)],
    ['Recorde histórico', formatPrice(detail.ath)],
    ['Em circulação', `${formatSupply(detail.circulatingSupply)} ${detail.symbol}`],
  ]

  return (
    <article aria-labelledby="titulo-moeda" className="flex flex-col gap-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <button type="button" onClick={onBack} className="self-start rounded-lg px-2 py-1 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300">
        ← Voltar para a lista
      </button>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img src={detail.image} alt="" className="h-14 w-14 rounded-full" />
          <div>
            <h2 id="titulo-moeda" ref={titleRef} tabIndex={-1} className="text-2xl font-bold text-slate-900 focus:outline-none">
              {detail.name} <span className="text-base font-medium text-slate-500">{detail.symbol}</span>
            </h2>
            {detail.rank && <p className="text-sm text-slate-500">#{detail.rank} em valor de mercado</p>}
          </div>
          <FavoriteStar name={detail.name} active={favorite} onToggle={onToggleFavorite} />
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold tabular-nums text-slate-900" data-testid="detail-price">{formatPrice(detail.price)}</p>
          <div className="mt-1 flex justify-end gap-2">
            <ChangeBadge value={detail.change24h} label="24 horas" />
            <ChangeBadge value={detail.change7d} label="7 dias" />
          </div>
        </div>
      </div>

      <PriceChart points={points} />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      {detail.homepage && (
        <a href={detail.homepage} target="_blank" rel="noreferrer" className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">
          Site oficial
        </a>
      )}
    </article>
  )
}
