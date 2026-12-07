import {
  API_BASE,
  CURRENCY,
  classifyStatus,
  toCoin,
  toDetail,
  toPoints,
  toSearchResult,
  type Coin,
  type CoinDetail,
  type PricePoint,
  type RawCoinDetail,
  type RawMarketCoin,
  type RawSearchCoin,
  type SearchResult,
} from '../lib/crypto'

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(path, API_BASE)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const response = await fetch(url)
  if (!response.ok) throw classifyStatus(response.status)
  return (await response.json()) as T
}

/** Top 50 por valor de mercado, ou só as moedas pedidas (usado na aba de favoritas). */
export async function getMarkets(ids?: string[]): Promise<Coin[]> {
  if (ids && ids.length === 0) return []
  const params: Record<string, string> = {
    vs_currency: CURRENCY,
    order: 'market_cap_desc',
    per_page: '50',
    page: '1',
    price_change_percentage: '24h',
  }
  if (ids) params.ids = ids.join(',')
  return (await get<RawMarketCoin[]>('coins/markets', params)).map(toCoin)
}

export async function searchCoins(query: string): Promise<SearchResult[]> {
  const data = await get<{ coins: RawSearchCoin[] }>('search', { query: query.trim() })
  return data.coins.slice(0, 10).map(toSearchResult)
}

export interface CoinData {
  detail: CoinDetail
  points: PricePoint[]
}

export async function getCoin(id: string): Promise<CoinData> {
  const path = `coins/${encodeURIComponent(id)}`
  const [raw, chart] = await Promise.all([
    get<RawCoinDetail>(path, { localization: 'false', tickers: 'false', community_data: 'false', developer_data: 'false', sparkline: 'false' }),
    get<{ prices: [number, number][] }>(`${path}/market_chart`, { vs_currency: CURRENCY, days: '7' }),
  ])
  return { detail: toDetail(raw), points: toPoints(chart.prices) }
}
