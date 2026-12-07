import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, throwError } from 'rxjs';
import {
  API_BASE,
  CURRENCY,
  Coin,
  CoinDetail,
  PricePoint,
  RawCoinDetail,
  RawMarketCoin,
  RawSearchCoin,
  SearchResult,
  classifyStatus,
  toCoin,
  toDetail,
  toPoints,
  toSearchResult,
} from './crypto';

export interface CoinData {
  detail: CoinDetail;
  points: PricePoint[];
}

@Injectable({ providedIn: 'root' })
export class CoinGeckoService {
  private readonly http = inject(HttpClient);

  private get<T>(path: string, params: Record<string, string>): Observable<T> {
    return this.http.get<T>(API_BASE + path, { params }).pipe(
      catchError((error: HttpErrorResponse) => throwError(() => (error.status ? classifyStatus(error.status) : error))),
    );
  }

  /** Top 50 por valor de mercado, ou só as moedas pedidas (usado na aba de favoritas). */
  getMarkets(ids?: string[]): Observable<Coin[]> {
    if (ids && ids.length === 0) return of([]);
    const params: Record<string, string> = {
      vs_currency: CURRENCY,
      order: 'market_cap_desc',
      per_page: '50',
      page: '1',
      price_change_percentage: '24h',
    };
    if (ids) params['ids'] = ids.join(',');
    return this.get<RawMarketCoin[]>('coins/markets', params).pipe(map((coins) => coins.map(toCoin)));
  }

  searchCoins(query: string): Observable<SearchResult[]> {
    return this.get<{ coins: RawSearchCoin[] }>('search', { query: query.trim() }).pipe(
      map((data) => data.coins.slice(0, 10).map(toSearchResult)),
    );
  }

  getCoin(id: string): Observable<CoinData> {
    const path = `coins/${encodeURIComponent(id)}`;
    return forkJoin([
      this.get<RawCoinDetail>(path, { localization: 'false', tickers: 'false', community_data: 'false', developer_data: 'false', sparkline: 'false' }),
      this.get<{ prices: [number, number][] }>(`${path}/market_chart`, { vs_currency: CURRENCY, days: '7' }),
    ]).pipe(map(([raw, chart]) => ({ detail: toDetail(raw), points: toPoints(chart.prices) })));
  }
}
