export const API_BASE = 'https://api.coingecko.com/api/v3/';
export const CURRENCY = 'brl';

export interface RawMarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  price_change_percentage_24h: number | null;
}

export interface Coin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  price: number | null;
  marketCap: number | null;
  rank: number | null;
  change24h: number | null;
}

type BrlValue = Partial<Record<string, number | null>>;

export interface RawCoinDetail {
  id: string;
  symbol: string;
  name: string;
  image: { large?: string; small?: string };
  market_cap_rank: number | null;
  links?: { homepage?: string[] };
  market_data: {
    current_price: BrlValue;
    market_cap: BrlValue;
    total_volume: BrlValue;
    high_24h: BrlValue;
    low_24h: BrlValue;
    ath: BrlValue;
    price_change_percentage_24h: number | null;
    price_change_percentage_7d: number | null;
    circulating_supply: number | null;
  };
}

export interface CoinDetail {
  id: string;
  symbol: string;
  name: string;
  image: string;
  rank: number | null;
  price: number | null;
  change24h: number | null;
  change7d: number | null;
  marketCap: number | null;
  volume: number | null;
  high24h: number | null;
  low24h: number | null;
  ath: number | null;
  circulatingSupply: number | null;
  homepage: string | null;
}

export interface RawSearchCoin {
  id: string;
  name: string;
  symbol: string;
  market_cap_rank: number | null;
  thumb: string;
}

export interface SearchResult {
  id: string;
  name: string;
  symbol: string;
  rank: number | null;
  thumb: string;
}

export interface PricePoint {
  time: number;
  price: number;
}

export interface Chart {
  line: string;
  area: string;
  min: number;
  max: number;
  first: number;
  last: number;
  changePct: number;
}

export type CryptoErrorKind = 'rate-limit' | 'not-found' | 'unknown';

export class CryptoError extends Error {
  readonly kind: CryptoErrorKind;

  constructor(kind: CryptoErrorKind) {
    super(`CoinGecko: ${kind}`);
    this.name = 'CryptoError';
    this.kind = kind;
  }
}

export function classifyStatus(status: number): CryptoError {
  if (status === 429) return new CryptoError('rate-limit');
  if (status === 404) return new CryptoError('not-found');
  return new CryptoError('unknown');
}

export function errorMessage(error: unknown): string {
  if (error instanceof CryptoError) {
    if (error.kind === 'rate-limit') {
      return 'A API gratuita da CoinGecko limitou as consultas por agora. Espere cerca de um minuto e tente de novo.';
    }
    if (error.kind === 'not-found') return 'Não encontramos essa moeda.';
  }
  return 'Não foi possível carregar as cotações. Verifique sua conexão e tente de novo.';
}

export function toCoin(raw: RawMarketCoin): Coin {
  return {
    id: raw.id,
    symbol: raw.symbol.toUpperCase(),
    name: raw.name,
    image: raw.image,
    price: raw.current_price,
    marketCap: raw.market_cap,
    rank: raw.market_cap_rank,
    change24h: raw.price_change_percentage_24h,
  };
}

function brl(value: BrlValue | undefined): number | null {
  const amount = value?.[CURRENCY];
  return typeof amount === 'number' ? amount : null;
}

export function toDetail(raw: RawCoinDetail): CoinDetail {
  const md = raw.market_data;
  const homepage = raw.links?.homepage?.find((url) => url.trim().length > 0) ?? null;
  return {
    id: raw.id,
    symbol: raw.symbol.toUpperCase(),
    name: raw.name,
    image: raw.image.large ?? raw.image.small ?? '',
    rank: raw.market_cap_rank,
    price: brl(md.current_price),
    change24h: md.price_change_percentage_24h,
    change7d: md.price_change_percentage_7d,
    marketCap: brl(md.market_cap),
    volume: brl(md.total_volume),
    high24h: brl(md.high_24h),
    low24h: brl(md.low_24h),
    ath: brl(md.ath),
    circulatingSupply: md.circulating_supply,
    homepage,
  };
}

export function toSearchResult(raw: RawSearchCoin): SearchResult {
  return { id: raw.id, name: raw.name, symbol: raw.symbol.toUpperCase(), rank: raw.market_cap_rank, thumb: raw.thumb };
}

export function toPoints(prices: [number, number][]): PricePoint[] {
  return prices.filter(([, price]) => Number.isFinite(price)).map(([time, price]) => ({ time, price }));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Monta os caminhos SVG da linha e da área do gráfico. Retorna null com menos de 2 pontos. */
export function buildChart(points: PricePoint[], width: number, height: number, padding = 8): Chart | null {
  if (points.length < 2) return null;
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const step = innerW / (points.length - 1);

  const coords = points.map((p, i) => {
    const x = round(padding + i * step);
    const y = max === min ? round(height / 2) : round(padding + ((max - p.price) / (max - min)) * innerH);
    return `${x},${y}`;
  });

  const line = `M${coords.join(' L')}`;
  const bottom = round(height - padding);
  const area = `${line} L${round(padding + innerW)},${bottom} L${padding},${bottom} Z`;
  const first = prices[0];
  const last = prices[prices.length - 1];
  return { line, area, min, max, first, last, changePct: first === 0 ? 0 : ((last - first) / first) * 100 };
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function filterCoins(coins: Coin[], query: string): Coin[] {
  const q = normalize(query);
  if (!q) return coins;
  return coins.filter((coin) => normalize(coin.name).includes(q) || normalize(coin.symbol).includes(q));
}

const brlFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlSmall = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumSignificantDigits: 2, maximumSignificantDigits: 4 });
const brlCompact = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 });
const numberCompact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });

export function formatPrice(value: number | null): string {
  if (value === null) return '—';
  return Math.abs(value) < 1 && value !== 0 ? brlSmall.format(value) : brlFormat.format(value);
}

export function formatCompact(value: number | null): string {
  return value === null ? '—' : brlCompact.format(value);
}

export function formatSupply(value: number | null): string {
  return value === null ? '—' : numberCompact.format(value);
}

export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${percent.format(value)}%`;
}

export type Trend = 'up' | 'down' | 'flat';

export function trend(value: number | null): Trend {
  if (value === null || Math.abs(value) < 0.005) return 'flat';
  return value > 0 ? 'up' : 'down';
}

export function formatClock(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

/* Favoritos: guardo só os ids, os preços vêm sempre atualizados da API. */
export const FAVORITES_KEY = 'cripto-agora:favoritas';

export function readFavorites(storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(FAVORITES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string' && id.length > 0) : [];
  } catch {
    return [];
  }
}

export function writeFavorites(storage: Pick<Storage, 'setItem'>, ids: string[]): void {
  try {
    storage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // sem espaço ou modo privado
  }
}

export function toggleFavorite(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}
