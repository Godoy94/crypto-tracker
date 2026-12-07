import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import * as api from './api/coingecko'
import { CryptoError, FAVORITES_KEY, toCoin, toDetail, toPoints } from './lib/crypto'
import { rawChart, rawDetail, rawMarket } from './lib/fixtures'

vi.mock('./api/coingecko')
const mocked = vi.mocked(api)

const coins = [
  rawMarket(),
  rawMarket({ id: 'ethereum', symbol: 'eth', name: 'Ethereum', current_price: 15000.5, market_cap_rank: 2, price_change_percentage_24h: -3.2 }),
  rawMarket({ id: 'solana', symbol: 'sol', name: 'Solana', current_price: 700, market_cap_rank: 7, price_change_percentage_24h: 0 }),
].map(toCoin)

const coinData: api.CoinData = { detail: toDetail(rawDetail), points: toPoints(rawChart) }

const rows = () => screen.queryAllByTestId('coin-row')
const rowNames = () => rows().map((row) => within(row).getByRole('button', { name: /ver detalhes/ }).textContent)

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
  mocked.getMarkets.mockResolvedValue(coins)
})

describe('App', () => {
  it('carrega o top 50 com preço em reais e variação', async () => {
    render(<App />)
    expect(screen.getByText('Carregando cotações...')).toBeInTheDocument()
    expect(await screen.findAllByTestId('coin-row')).toHaveLength(3)

    const btc = rows()[0]
    expect(btc).toHaveTextContent(/R\$\s268\.510,00/)
    expect(btc).toHaveTextContent('+6,45%')
    expect(rows()[1]).toHaveTextContent('-3,20%')
    expect(screen.getByText(/Atualizado às/)).toBeInTheDocument()
    expect(mocked.getMarkets).toHaveBeenCalledWith(undefined)
  })

  it('mostra erro e tenta de novo', async () => {
    mocked.getMarkets.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(coins)
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Verifique sua conexão')
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findAllByTestId('coin-row')).toHaveLength(3)
  })

  it('explica quando a API limita as consultas', async () => {
    mocked.getMarkets.mockRejectedValueOnce(new CryptoError('rate-limit'))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('limitou as consultas')
  })

  it('filtra a lista pelo nome ou símbolo', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByTestId('coin-row')
    await user.type(screen.getByLabelText('Buscar moeda'), 'SOL')
    expect(rowNames()).toEqual(['SolanaSOL: ver detalhes'])
  })

  it('procura em todas as moedas quando a lista não tem e abre o resultado', async () => {
    mocked.searchCoins.mockResolvedValue([{ id: 'pepe', name: 'Pepe', symbol: 'PEPE', rank: 30, thumb: 'p.png' }])
    mocked.getCoin.mockResolvedValue(coinData)
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByTestId('coin-row')

    await user.type(screen.getByLabelText('Buscar moeda'), 'pepe')
    expect(screen.getByText('Nenhuma moeda da lista combina com "pepe".')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Procurar em todas as moedas' }))
    expect(mocked.searchCoins).toHaveBeenCalledWith('pepe')

    await user.click(await screen.findByRole('button', { name: /Pepe/ }))
    expect(mocked.getCoin).toHaveBeenCalledWith('pepe')
  })

  it('abre os detalhes com o gráfico de 7 dias e volta', async () => {
    mocked.getCoin.mockResolvedValue(coinData)
    const user = userEvent.setup()
    render(<App />)
    await user.click((await screen.findAllByRole('button', { name: /ver detalhes/ }))[0])

    const title = await screen.findByRole('heading', { level: 2, name: /Bitcoin/ })
    expect(title).toHaveFocus()
    expect(screen.getByTestId('detail-price')).toHaveTextContent(/R\$\s268\.072,00/)
    expect(screen.getByRole('img', { name: /variação de \+10,00%/ })).toBeInTheDocument()
    expect(screen.getByText('Recorde histórico')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Site oficial' })).toHaveAttribute('href', 'http://www.bitcoin.org')

    await user.click(screen.getByRole('button', { name: /Voltar para a lista/ }))
    expect(rows()).toHaveLength(3)
  })

  it('mostra erro quando o detalhe falha', async () => {
    mocked.getCoin.mockRejectedValue(new CryptoError('not-found'))
    const user = userEvent.setup()
    render(<App />)
    await user.click((await screen.findAllByRole('button', { name: /ver detalhes/ }))[0])
    expect(await screen.findByRole('alert')).toHaveTextContent('Não encontramos essa moeda.')
  })

  it('favorita, salva no localStorage e mostra na aba de favoritas', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByTestId('coin-row')

    await user.click(screen.getByRole('button', { name: 'Favoritar Solana' }))
    expect(screen.getByRole('button', { name: 'Remover Solana das favoritas' })).toHaveAttribute('aria-pressed', 'true')
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(['solana'])

    mocked.getMarkets.mockResolvedValueOnce([coins[2]])
    await user.click(screen.getByRole('button', { name: 'Favoritas (1)' }))
    expect(mocked.getMarkets).toHaveBeenLastCalledWith(['solana'])
    expect(await screen.findAllByTestId('coin-row')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Remover Solana das favoritas' }))
    expect(rows()).toHaveLength(0)
    expect(screen.getByTestId('no-favorites')).toBeInTheDocument()
  })

  it('atualiza as cotações pelo botão', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByTestId('coin-row')
    await user.click(screen.getByRole('button', { name: 'Atualizar' }))
    await screen.findAllByTestId('coin-row')
    expect(mocked.getMarkets).toHaveBeenCalledTimes(2)
  })
})
