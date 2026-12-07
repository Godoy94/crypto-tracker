import { CryptoError } from '../lib/crypto'
import { rawChart, rawDetail, rawMarket } from '../lib/fixtures'
import { getCoin, getMarkets, searchCoins } from './coingecko'

const fetchMock = vi.fn()
const reply = (body: unknown, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
const url = (call = 0) => fetchMock.mock.calls[call][0] as URL

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('api da CoinGecko', () => {
  it('pede o top 50 em reais com a variação de 24h', async () => {
    fetchMock.mockReturnValue(reply([rawMarket()]))
    const coins = await getMarkets()
    expect(url().pathname).toBe('/api/v3/coins/markets')
    expect(Object.fromEntries(url().searchParams)).toEqual({
      vs_currency: 'brl',
      order: 'market_cap_desc',
      per_page: '50',
      page: '1',
      price_change_percentage: '24h',
    })
    expect(coins[0].symbol).toBe('BTC')
  })

  it('busca só as favoritas pelos ids e não chama a API sem ids', async () => {
    fetchMock.mockReturnValue(reply([]))
    await getMarkets(['bitcoin', 'solana'])
    expect(url().searchParams.get('ids')).toBe('bitcoin,solana')

    await expect(getMarkets([])).resolves.toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('transforma 429 em erro de limite', async () => {
    fetchMock.mockReturnValue(reply({}, 429))
    const error = await getMarkets().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(CryptoError)
    expect((error as CryptoError).kind).toBe('rate-limit')
  })

  it('procura moedas e limita a 10 resultados', async () => {
    const coins = Array.from({ length: 15 }, (_, i) => ({ id: `c${i}`, name: `Coin ${i}`, symbol: `c${i}`, market_cap_rank: i + 1, thumb: '' }))
    fetchMock.mockReturnValue(reply({ coins }))
    const results = await searchCoins(' pepe ')
    expect(url().searchParams.get('query')).toBe('pepe')
    expect(results).toHaveLength(10)
    expect(results[0]).toEqual({ id: 'c0', name: 'Coin 0', symbol: 'C0', rank: 1, thumb: '' })
  })

  it('carrega detalhe e gráfico de 7 dias em paralelo', async () => {
    fetchMock.mockImplementation((u: URL) => (u.pathname.endsWith('market_chart') ? reply({ prices: rawChart }) : reply(rawDetail)))
    const data = await getCoin('bitcoin')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const chartUrl = fetchMock.mock.calls.map((c) => c[0] as URL).find((u) => u.pathname.endsWith('market_chart'))!
    expect(chartUrl.searchParams.get('days')).toBe('7')
    expect(data.detail.name).toBe('Bitcoin')
    expect(data.points).toHaveLength(4)
  })
})
