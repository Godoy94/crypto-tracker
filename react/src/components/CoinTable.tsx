import { formatCompact, formatPrice, type Coin } from '../lib/crypto'
import { ChangeBadge } from './ChangeBadge'
import { FavoriteStar } from './FavoriteStar'

interface Props {
  coins: Coin[]
  isFavorite: (id: string) => boolean
  onToggleFavorite: (id: string) => void
  onOpen: (id: string) => void
}

export function CoinTable({ coins, isFavorite, onToggleFavorite, onOpen }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Cotações em reais</caption>
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="w-10 px-3 py-3"><span className="sr-only">Favorita</span></th>
            <th scope="col" className="hidden px-2 py-3 sm:table-cell">#</th>
            <th scope="col" className="px-2 py-3">Moeda</th>
            <th scope="col" className="px-2 py-3 text-right">Preço</th>
            <th scope="col" className="px-2 py-3 text-right">24h</th>
            <th scope="col" className="hidden px-4 py-3 text-right md:table-cell">Valor de mercado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {coins.map((coin) => (
            <tr key={coin.id} data-testid="coin-row" className="transition hover:bg-emerald-50/50">
              <td className="px-3 py-3">
                <FavoriteStar name={coin.name} active={isFavorite(coin.id)} onToggle={() => onToggleFavorite(coin.id)} />
              </td>
              <td className="hidden px-2 py-3 text-slate-500 sm:table-cell">{coin.rank ?? '—'}</td>
              <td className="px-2 py-3">
                <button type="button" onClick={() => onOpen(coin.id)} className="flex items-center gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300">
                  <img src={coin.image} alt="" className="h-7 w-7 rounded-full" loading="lazy" />
                  <span>
                    <span className="block font-semibold text-slate-900 hover:underline">{coin.name}</span>
                    <span className="block text-xs text-slate-500">{coin.symbol}</span>
                  </span>
                  <span className="sr-only">: ver detalhes</span>
                </button>
              </td>
              <td className="px-2 py-3 text-right font-medium tabular-nums text-slate-900">{formatPrice(coin.price)}</td>
              <td className="px-2 py-3 text-right"><ChangeBadge value={coin.change24h} /></td>
              <td className="hidden px-4 py-3 text-right tabular-nums text-slate-600 md:table-cell">{formatCompact(coin.marketCap)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
