import {
  CryptoError,
  buildChart,
  classifyStatus,
  errorMessage,
  filterCoins,
  formatCompact,
  formatPercent,
  formatPrice,
  readFavorites,
  toCoin,
  toDetail,
  toPoints,
  toggleFavorite,
  trend,
  writeFavorites,
  FAVORITES_KEY,
} from './crypto';
import { rawChart, rawDetail, rawMarket } from './fixtures';

const clean = (text: string) => text.replace(/\s/g, ' ');

describe('conversão da CoinGecko', () => {
  it('converte a moeda da listagem e deixa o símbolo em maiúsculas', () => {
    expect(toCoin(rawMarket())).toEqual({
      id: 'bitcoin',
      symbol: 'BTC',
      name: 'Bitcoin',
      image: 'https://example.com/btc.png',
      price: 268510,
      marketCap: 5397256704664,
      rank: 1,
      change24h: 6.44742,
    });
  });

  it('pega os valores em reais no detalhe e o primeiro site preenchido', () => {
    const detail = toDetail(rawDetail);
    expect(detail.price).toBe(268072);
    expect(detail.change7d).toBeCloseTo(-22.24, 2);
    expect(detail.image).toBe('https://example.com/btc-large.png');
    expect(detail.homepage).toBe('http://www.bitcoin.org');
  });

  it('usa null quando falta o valor em reais', () => {
    const detail = toDetail({ ...rawDetail, links: undefined, market_data: { ...rawDetail.market_data, ath: {}, high_24h: { brl: null } } });
    expect(detail.ath).toBeNull();
    expect(detail.high24h).toBeNull();
    expect(detail.homepage).toBeNull();
  });

  it('descarta pontos inválidos do histórico', () => {
    expect(toPoints([[1, 10], [2, Number.NaN], [3, 12]])).toEqual([
      { time: 1, price: 10 },
      { time: 3, price: 12 },
    ]);
  });
});

describe('gráfico', () => {
  it('monta a linha e a área dentro da área útil', () => {
    const chart = buildChart(toPoints(rawChart), 100, 50, 5)!;
    expect(chart.min).toBe(250000);
    expect(chart.max).toBe(350000);
    expect(chart.line).toBe('M5,25 L35,45 L65,5 L95,13');
    expect(chart.area).toBe('M5,25 L35,45 L65,5 L95,13 L95,45 L5,45 Z');
    expect(chart.changePct).toBeCloseTo(10);
  });

  it('desenha uma linha reta quando o preço não muda', () => {
    const chart = buildChart([{ time: 1, price: 5 }, { time: 2, price: 5 }], 100, 50, 0)!;
    expect(chart.line).toBe('M0,25 L100,25');
    expect(chart.changePct).toBe(0);
  });

  it('não monta gráfico com menos de dois pontos', () => {
    expect(buildChart([], 100, 50)).toBeNull();
    expect(buildChart([{ time: 1, price: 5 }], 100, 50)).toBeNull();
  });
});

describe('busca na lista', () => {
  const coins = [rawMarket(), rawMarket({ id: 'ethereum', symbol: 'eth', name: 'Ethereum' }), rawMarket({ id: 'tether', symbol: 'usdt', name: 'Tether' })].map(toCoin);

  it('procura pelo nome ou pelo símbolo, sem diferenciar maiúsculas', () => {
    expect(filterCoins(coins, 'ETH').map((c) => c.id)).toEqual(['ethereum', 'tether']);
    expect(filterCoins(coins, 'usdt').map((c) => c.id)).toEqual(['tether']);
    expect(filterCoins(coins, '  ')).toHaveLength(3);
    expect(filterCoins(coins, 'dogecoin')).toEqual([]);
  });
});

describe('formatação em pt-BR', () => {
  it('formata preços em reais, com mais casas para moedas baratas', () => {
    expect(clean(formatPrice(268510))).toBe('R$ 268.510,00');
    expect(clean(formatPrice(0.000012345))).toBe('R$ 0,00001235');
    expect(formatPrice(null)).toBe('—');
  });

  it('abrevia valores grandes', () => {
    expect(clean(formatCompact(5397256704664))).toBe('R$ 5,4 tri');
    expect(formatCompact(null)).toBe('—');
  });

  it('mostra o sinal na variação', () => {
    expect(formatPercent(6.44742)).toBe('+6,45%');
    expect(formatPercent(-2.1)).toBe('-2,10%');
    expect(formatPercent(0)).toBe('0,00%');
    expect(formatPercent(null)).toBe('—');
  });

  it('classifica a tendência', () => {
    expect(trend(1.2)).toBe('up');
    expect(trend(-0.5)).toBe('down');
    expect(trend(0.001)).toBe('flat');
    expect(trend(null)).toBe('flat');
  });
});

describe('erros', () => {
  it('identifica limite de requisições e moeda inexistente', () => {
    expect(classifyStatus(429).kind).toBe('rate-limit');
    expect(classifyStatus(404).kind).toBe('not-found');
    expect(classifyStatus(500).kind).toBe('unknown');
  });

  it('gera mensagens em português', () => {
    expect(errorMessage(new CryptoError('rate-limit'))).toContain('limitou as consultas');
    expect(errorMessage(new CryptoError('not-found'))).toBe('Não encontramos essa moeda.');
    expect(errorMessage(new Error('rede'))).toContain('Verifique sua conexão');
  });
});

describe('favoritas', () => {
  function memoryStorage(initial: Record<string, string> = {}) {
    const data = new Map(Object.entries(initial));
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  }

  it('lê só ids válidos e aguenta JSON quebrado', () => {
    expect(readFavorites(memoryStorage({ [FAVORITES_KEY]: '["bitcoin", 3, "", "solana"]' }))).toEqual(['bitcoin', 'solana']);
    expect(readFavorites(memoryStorage({ [FAVORITES_KEY]: 'nada' }))).toEqual([]);
  });

  it('adiciona, remove e grava', () => {
    const storage = memoryStorage();
    let ids = toggleFavorite([], 'bitcoin');
    ids = toggleFavorite(ids, 'solana');
    ids = toggleFavorite(ids, 'bitcoin');
    writeFavorites(storage, ids);
    expect(readFavorites(storage)).toEqual(['solana']);
  });
});
