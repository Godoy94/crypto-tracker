import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CoinGeckoService } from './coingecko.service';
import { CryptoError } from './crypto';
import { rawChart, rawDetail, rawMarket } from './fixtures';

const BASE = 'https://api.coingecko.com/api/v3/';

describe('CoinGeckoService', () => {
  let service: CoinGeckoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CoinGeckoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pede o top 50 em reais com a variação de 24h', async () => {
    const result = firstValueFrom(service.getMarkets());
    const req = http.expectOne((r) => r.url === BASE + 'coins/markets');
    expect(req.request.params.get('vs_currency')).toBe('brl');
    expect(req.request.params.get('per_page')).toBe('50');
    expect(req.request.params.get('price_change_percentage')).toBe('24h');
    expect(req.request.params.has('ids')).toBe(false);
    req.flush([rawMarket()]);
    expect((await result)[0].symbol).toBe('BTC');
  });

  it('busca só as favoritas pelos ids e não chama a API sem ids', async () => {
    const result = firstValueFrom(service.getMarkets(['bitcoin', 'solana']));
    http.expectOne((r) => r.params.get('ids') === 'bitcoin,solana').flush([]);
    await result;

    expect(await firstValueFrom(service.getMarkets([]))).toEqual([]);
    http.expectNone(() => true);
  });

  it('transforma 429 em erro de limite', async () => {
    const result = firstValueFrom(service.getMarkets());
    http.expectOne((r) => r.url === BASE + 'coins/markets').flush({}, { status: 429, statusText: 'Too Many Requests' });
    const error = await result.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CryptoError);
    expect((error as CryptoError).kind).toBe('rate-limit');
  });

  it('procura moedas e limita a 10 resultados', async () => {
    const coins = Array.from({ length: 15 }, (_, i) => ({ id: `c${i}`, name: `Coin ${i}`, symbol: `c${i}`, market_cap_rank: i + 1, thumb: '' }));
    const result = firstValueFrom(service.searchCoins(' pepe '));
    http.expectOne((r) => r.url === BASE + 'search' && r.params.get('query') === 'pepe').flush({ coins });
    const found = await result;
    expect(found).toHaveLength(10);
    expect(found[0]).toEqual({ id: 'c0', name: 'Coin 0', symbol: 'C0', rank: 1, thumb: '' });
  });

  it('carrega detalhe e gráfico de 7 dias em paralelo', async () => {
    const result = firstValueFrom(service.getCoin('bitcoin'));
    http.expectOne((r) => r.url === BASE + 'coins/bitcoin').flush(rawDetail);
    http.expectOne((r) => r.url === BASE + 'coins/bitcoin/market_chart' && r.params.get('days') === '7').flush({ prices: rawChart });
    const data = await result;
    expect(data.detail.name).toBe('Bitcoin');
    expect(data.points).toHaveLength(4);
  });
});
