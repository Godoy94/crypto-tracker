import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { getCoin, getMarkets, searchCoins, type CoinData } from './api/coingecko'
import { CoinDetailView } from './components/CoinDetailView'
import { CoinTable } from './components/CoinTable'
import {
  errorMessage,
  filterCoins,
  formatClock,
  readFavorites,
  toggleFavorite,
  writeFavorites,
  type Coin,
  type SearchResult,
} from './lib/crypto'

type Tab = 'all' | 'favorites'
type ListState =
  | { status: 'loading' }
  | { status: 'ready'; coins: Coin[]; updatedAt: Date }
  | { status: 'error'; message: string }
type RemoteState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; results: SearchResult[] }
  | { status: 'error'; message: string }
type DetailState =
  | { status: 'closed' }
  | { status: 'loading'; id: string }
  | { status: 'ready'; data: CoinData }
  | { status: 'error'; id: string; message: string }

export default function App() {
  const [tab, setTab] = useState<Tab>('all')
  const [list, setList] = useState<ListState>({ status: 'loading' })
  const [favorites, setFavorites] = useState<string[]>(() => readFavorites(localStorage))
  const [query, setQuery] = useState('')
  const [remote, setRemote] = useState<RemoteState>({ status: 'idle' })
  const [detail, setDetail] = useState<DetailState>({ status: 'closed' })

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    // "active" evita que a resposta de uma aba antiga sobrescreva a atual.
    let active = true
    getMarkets(tab === 'favorites' ? readFavorites(localStorage) : undefined)
      .then((coins) => active && setList({ status: 'ready', coins, updatedAt: new Date() }))
      .catch((error: unknown) => active && setList({ status: 'error', message: errorMessage(error) }))
    return () => {
      active = false
    }
  }, [tab, reloadKey])

  function reload() {
    setList({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  const visible = useMemo(() => (list.status === 'ready' ? filterCoins(list.coins, query) : []), [list, query])

  function toggle(id: string) {
    const next = toggleFavorite(favorites, id)
    setFavorites(next)
    writeFavorites(localStorage, next)
    // Na aba de favoritas, tirar a estrela tira a moeda da lista na hora.
    if (tab === 'favorites' && list.status === 'ready' && !next.includes(id)) {
      setList({ ...list, coins: list.coins.filter((coin) => coin.id !== id) })
    }
  }

  function changeTab(next: Tab) {
    if (next !== tab) setList({ status: 'loading' })
    setTab(next)
    setQuery('')
    setRemote({ status: 'idle' })
    setDetail({ status: 'closed' })
  }

  async function open(id: string) {
    setDetail({ status: 'loading', id })
    try {
      setDetail({ status: 'ready', data: await getCoin(id) })
    } catch (error) {
      setDetail({ status: 'error', id, message: errorMessage(error) })
    }
  }

  async function searchEverywhere() {
    setRemote({ status: 'loading' })
    try {
      setRemote({ status: 'ready', results: await searchCoins(query) })
    } catch (error) {
      setRemote({ status: 'error', message: errorMessage(error) })
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-gradient-to-br from-slate-900 via-emerald-900 to-emerald-700 px-4 pb-20 pt-10 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-200">Versão React</p>
          <h1 className="mt-1 text-4xl font-bold sm:text-5xl">Cripto Agora 🪙</h1>
          <p className="mt-2 max-w-2xl text-emerald-50">Cotação das principais criptomoedas em reais, com variação do dia e gráfico da semana.</p>
        </div>
      </header>

      <main className="mx-auto -mt-12 flex max-w-5xl flex-col gap-4 px-4 pb-16">
        <nav aria-label="Listas" className="flex gap-2">
          <TabButton active={tab === 'all'} onClick={() => changeTab('all')}>Top 50</TabButton>
          <TabButton active={tab === 'favorites'} onClick={() => changeTab('favorites')}>Favoritas ({favorites.length})</TabButton>
        </nav>

        <div aria-live="polite" className="flex flex-col gap-4">
          {detail.status === 'loading' && <Loading text="Carregando detalhes..." />}
          {detail.status === 'error' && (
            <ErrorBox message={detail.message} onRetry={() => open(detail.id)}>
              <button type="button" onClick={() => setDetail({ status: 'closed' })} className="rounded-lg bg-white px-4 py-2 font-semibold text-red-700 ring-1 ring-red-200">Voltar</button>
            </ErrorBox>
          )}
          {detail.status === 'ready' && (
            <CoinDetailView
              data={detail.data}
              favorite={favorites.includes(detail.data.detail.id)}
              onToggleFavorite={() => toggle(detail.data.detail.id)}
              onBack={() => setDetail({ status: 'closed' })}
            />
          )}

          {detail.status === 'closed' && (
            <>
              <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex-1">
                  <label htmlFor="busca" className="mb-1 block text-sm font-medium text-slate-700">Buscar moeda</label>
                  <input
                    id="busca"
                    type="search"
                    autoComplete="off"
                    placeholder="Nome ou símbolo, ex.: Solana ou SOL"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setRemote({ status: 'idle' })
                    }}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-200"
                  />
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-500">
                  {list.status === 'ready' && <span>Atualizado às {formatClock(list.updatedAt)}</span>}
                  <button
                    type="button"
                    onClick={reload}
                    disabled={list.status === 'loading'}
                    className="rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 disabled:opacity-50"
                  >
                    Atualizar
                  </button>
                </div>
              </div>

              {list.status === 'loading' && <Loading text="Carregando cotações..." />}
              {list.status === 'error' && <ErrorBox message={list.message} onRetry={reload} />}
              {list.status === 'ready' && tab === 'favorites' && favorites.length === 0 && (
                <Empty icon="☆" title="Nenhuma favorita ainda." testId="no-favorites">Toque na estrela de uma moeda para acompanhar aqui.</Empty>
              )}
              {list.status === 'ready' && visible.length > 0 && (
                <CoinTable coins={visible} isFavorite={(id) => favorites.includes(id)} onToggleFavorite={toggle} onOpen={open} />
              )}
              {list.status === 'ready' && query.trim() && visible.length === 0 && (
                <Empty icon="🔎" title={`Nenhuma moeda da lista combina com "${query.trim()}".`}>
                  {query.trim().length >= 2 && remote.status === 'idle' && (
                    <button type="button" onClick={searchEverywhere} className="mt-2 rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300">
                      Procurar em todas as moedas
                    </button>
                  )}
                </Empty>
              )}
              {remote.status === 'loading' && <Loading text="Procurando..." />}
              {remote.status === 'error' && <ErrorBox message={remote.message} onRetry={searchEverywhere} />}
              {remote.status === 'ready' && (
                remote.results.length === 0 ? (
                  <p role="status" className="text-center text-sm text-slate-600">A CoinGecko também não encontrou nada com esse nome.</p>
                ) : (
                  <ul aria-label="Resultados em todas as moedas" className="divide-y divide-slate-100 rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                    {remote.results.map((coin) => (
                      <li key={coin.id}>
                        <button type="button" onClick={() => open(coin.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300">
                          <img src={coin.thumb} alt="" className="h-6 w-6 rounded-full" />
                          <span className="font-semibold text-slate-900">{coin.name}</span>
                          <span className="text-sm text-slate-500">{coin.symbol}</span>
                          {coin.rank && <span className="ml-auto text-xs text-slate-400">#{coin.rank}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              )}
            </>
          )}
        </div>
      </main>

      <footer className="pb-8 text-center text-xs text-slate-500">
        Dados da <a href="https://www.coingecko.com/" target="_blank" rel="noreferrer" className="underline hover:text-slate-700">CoinGecko</a>. Não é recomendação de investimento.
      </footer>
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-5 py-2 text-sm font-semibold shadow-sm transition focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 ${active ? 'bg-white text-emerald-800' : 'bg-white/20 text-white hover:bg-white/30'}`}
    >
      {children}
    </button>
  )
}

function Loading({ text }: { text: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 rounded-2xl bg-white p-8 text-slate-600 ring-1 ring-slate-200">
      <span className="h-6 w-6 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" aria-hidden="true" />
      <span>{text}</span>
    </div>
  )
}

function ErrorBox({ message, onRetry, children }: { message: string; onRetry: () => void; children?: ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl bg-red-50 p-8 text-center text-red-900 ring-1 ring-red-200">
      <p className="text-5xl" aria-hidden="true">⚠️</p>
      <p className="mt-3 font-semibold">{message}</p>
      <div className="mt-4 flex justify-center gap-2 text-sm">
        <button type="button" onClick={onRetry} className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300">Tentar novamente</button>
        {children}
      </div>
    </div>
  )
}

function Empty({ icon, title, children, testId }: { icon: string; title: string; children?: ReactNode; testId?: string }) {
  return (
    <div role="status" data-testid={testId} className="rounded-2xl bg-white p-8 text-center text-slate-700 ring-1 ring-slate-200">
      <p className="text-5xl" aria-hidden="true">{icon}</p>
      <p className="mt-3 font-semibold">{title}</p>
      {children && <div className="mt-2 text-sm">{children}</div>}
    </div>
  )
}
