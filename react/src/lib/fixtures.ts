import type { RawCoinDetail, RawMarketCoin } from './crypto';

export function rawMarket(overrides: Partial<RawMarketCoin> = {}): RawMarketCoin {
  return {
    id: 'bitcoin',
    symbol: 'btc',
    name: 'Bitcoin',
    image: 'https://example.com/btc.png',
    current_price: 268510,
    market_cap: 5397256704664,
    market_cap_rank: 1,
    price_change_percentage_24h: 6.44742,
    ...overrides,
  };
}

export const rawDetail: RawCoinDetail = {
  id: 'bitcoin',
  symbol: 'btc',
  name: 'Bitcoin',
  image: { large: 'https://example.com/btc-large.png', small: 'https://example.com/btc-small.png' },
  market_cap_rank: 1,
  links: { homepage: ['', 'http://www.bitcoin.org'] },
  market_data: {
    current_price: { brl: 268072, usd: 50000 },
    market_cap: { brl: 5393591216739 },
    total_volume: { brl: 267637033127 },
    high_24h: { brl: 270565 },
    low_24h: { brl: 247848 },
    ath: { brl: 685780 },
    price_change_percentage_24h: 6.14338,
    price_change_percentage_7d: -22.23778,
    circulating_supply: 20119925,
  },
};

export const rawChart: [number, number][] = [
  [1796011200000, 300000],
  [1796097600000, 250000],
  [1796184000000, 350000],
  [1796270400000, 330000],
];
