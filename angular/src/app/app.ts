import { Component, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { CoinDetailView } from './components/coin-detail';
import { CoinTable } from './components/coin-table';
import { CoinData, CoinGeckoService } from './crypto/coingecko.service';
import { Coin, SearchResult, errorMessage, filterCoins, formatClock, readFavorites, toggleFavorite, writeFavorites } from './crypto/crypto';

type Tab = 'all' | 'favorites';
type ListState =
  | { status: 'loading' }
  | { status: 'ready'; coins: Coin[]; updatedAt: Date }
  | { status: 'error'; message: string };
type RemoteState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; results: SearchResult[] }
  | { status: 'error'; message: string };
type DetailState =
  | { status: 'closed' }
  | { status: 'loading'; id: string }
  | { status: 'ready'; data: CoinData }
  | { status: 'error'; id: string; message: string };

@Component({
  selector: 'app-root',
  imports: [CoinDetailView, CoinTable],
  templateUrl: './app.html',
})
export class App {
  private readonly api = inject(CoinGeckoService);
  private listRequest?: Subscription;

  protected readonly tab = signal<Tab>('all');
  protected readonly list = signal<ListState>({ status: 'loading' });
  protected readonly favorites = signal<string[]>(readFavorites(localStorage));
  protected readonly query = signal('');
  protected readonly remote = signal<RemoteState>({ status: 'idle' });
  protected readonly detail = signal<DetailState>({ status: 'closed' });

  protected readonly visible = computed(() => {
    const list = this.list();
    return list.status === 'ready' ? filterCoins(list.coins, this.query()) : [];
  });
  protected readonly trimmedQuery = computed(() => this.query().trim());
  protected readonly formatClock = formatClock;

  constructor() {
    this.loadList();
  }

  protected loadList(): void {
    // Cancela a carga anterior para uma resposta antiga não sobrescrever a aba atual.
    this.listRequest?.unsubscribe();
    this.list.set({ status: 'loading' });
    const ids = this.tab() === 'favorites' ? readFavorites(localStorage) : undefined;
    this.listRequest = this.api.getMarkets(ids).subscribe({
      next: (coins) => this.list.set({ status: 'ready', coins, updatedAt: new Date() }),
      error: (error: unknown) => this.list.set({ status: 'error', message: errorMessage(error) }),
    });
  }

  protected changeTab(tab: Tab): void {
    this.query.set('');
    this.remote.set({ status: 'idle' });
    this.detail.set({ status: 'closed' });
    if (tab === this.tab()) return;
    this.tab.set(tab);
    this.loadList();
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.remote.set({ status: 'idle' });
  }

  protected toggle(id: string): void {
    const next = toggleFavorite(this.favorites(), id);
    this.favorites.set(next);
    writeFavorites(localStorage, next);
    // Na aba de favoritas, tirar a estrela tira a moeda da lista na hora.
    const list = this.list();
    if (this.tab() === 'favorites' && list.status === 'ready' && !next.includes(id)) {
      this.list.set({ ...list, coins: list.coins.filter((coin) => coin.id !== id) });
    }
  }

  protected open(id: string): void {
    this.detail.set({ status: 'loading', id });
    this.api.getCoin(id).subscribe({
      next: (data) => this.detail.set({ status: 'ready', data }),
      error: (error: unknown) => this.detail.set({ status: 'error', id, message: errorMessage(error) }),
    });
  }

  protected searchEverywhere(): void {
    this.remote.set({ status: 'loading' });
    this.api.searchCoins(this.query()).subscribe({
      next: (results) => this.remote.set({ status: 'ready', results }),
      error: (error: unknown) => this.remote.set({ status: 'error', message: errorMessage(error) }),
    });
  }

  protected closeDetail(): void {
    this.detail.set({ status: 'closed' });
  }
}
