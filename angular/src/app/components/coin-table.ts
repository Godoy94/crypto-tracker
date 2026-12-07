import { Component, input, output } from '@angular/core';
import { Coin, formatCompact, formatPrice } from '../crypto/crypto';
import { ChangeBadge } from './change-badge';
import { FavoriteStar } from './favorite-star';

@Component({
  selector: 'app-coin-table',
  imports: [ChangeBadge, FavoriteStar],
  template: `
    <div class="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <table class="w-full text-left text-sm">
        <caption class="sr-only">Cotações em reais</caption>
        <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" class="w-10 px-3 py-3"><span class="sr-only">Favorita</span></th>
            <th scope="col" class="hidden px-2 py-3 sm:table-cell">#</th>
            <th scope="col" class="px-2 py-3">Moeda</th>
            <th scope="col" class="px-2 py-3 text-right">Preço</th>
            <th scope="col" class="px-2 py-3 text-right">24h</th>
            <th scope="col" class="hidden px-4 py-3 text-right md:table-cell">Valor de mercado</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (coin of coins(); track coin.id) {
            <tr data-testid="coin-row" class="transition hover:bg-emerald-50/50">
              <td class="px-3 py-3">
                <app-favorite-star [name]="coin.name" [active]="favorites().includes(coin.id)" (toggled)="toggleFavorite.emit(coin.id)" />
              </td>
              <td class="hidden px-2 py-3 text-slate-500 sm:table-cell">{{ coin.rank ?? '—' }}</td>
              <td class="px-2 py-3">
                <button type="button" (click)="open.emit(coin.id)" class="flex items-center gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300">
                  <img [src]="coin.image" alt="" class="h-7 w-7 rounded-full" loading="lazy" />
                  <span>
                    <span class="block font-semibold text-slate-900 hover:underline">{{ coin.name }}</span>
                    <span class="block text-xs text-slate-500">{{ coin.symbol }}</span>
                  </span>
                  <span class="sr-only">: ver detalhes</span>
                </button>
              </td>
              <td class="px-2 py-3 text-right font-medium tabular-nums text-slate-900">{{ formatPrice(coin.price) }}</td>
              <td class="px-2 py-3 text-right"><app-change-badge [value]="coin.change24h" /></td>
              <td class="hidden px-4 py-3 text-right tabular-nums text-slate-600 md:table-cell">{{ formatCompact(coin.marketCap) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class CoinTable {
  readonly coins = input.required<Coin[]>();
  readonly favorites = input.required<string[]>();
  readonly toggleFavorite = output<string>();
  readonly open = output<string>();
  protected readonly formatPrice = formatPrice;
  protected readonly formatCompact = formatCompact;
}
