import { Component, ElementRef, computed, effect, input, output, viewChild } from '@angular/core';
import { CoinData } from '../crypto/coingecko.service';
import { formatCompact, formatPrice, formatSupply } from '../crypto/crypto';
import { ChangeBadge } from './change-badge';
import { FavoriteStar } from './favorite-star';
import { PriceChart } from './price-chart';

@Component({
  selector: 'app-coin-detail',
  imports: [ChangeBadge, FavoriteStar, PriceChart],
  template: `
    <article aria-labelledby="titulo-moeda" class="flex flex-col gap-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <button type="button" (click)="back.emit()" class="self-start rounded-lg px-2 py-1 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300">
        ← Voltar para a lista
      </button>
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <img [src]="detail().image" alt="" class="h-14 w-14 rounded-full" />
          <div>
            <h2 #title id="titulo-moeda" tabindex="-1" class="text-2xl font-bold text-slate-900 focus:outline-none">
              {{ detail().name }} <span class="text-base font-medium text-slate-500">{{ detail().symbol }}</span>
            </h2>
            @if (detail().rank) {
              <p class="text-sm text-slate-500">#{{ detail().rank }} em valor de mercado</p>
            }
          </div>
          <app-favorite-star [name]="detail().name" [active]="favorite()" (toggled)="toggleFavorite.emit()" />
        </div>
        <div class="text-right">
          <p class="text-3xl font-bold tabular-nums text-slate-900" data-testid="detail-price">{{ formatPrice(detail().price) }}</p>
          <div class="mt-1 flex justify-end gap-2">
            <app-change-badge [value]="detail().change24h" label="24 horas" />
            <app-change-badge [value]="detail().change7d" label="7 dias" />
          </div>
        </div>
      </div>

      <app-price-chart [points]="data().points" />

      <dl class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        @for (stat of stats(); track stat.label) {
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-xs text-slate-500">{{ stat.label }}</dt>
            <dd class="font-semibold tabular-nums text-slate-900">{{ stat.value }}</dd>
          </div>
        }
      </dl>

      @if (detail().homepage; as homepage) {
        <a [href]="homepage" target="_blank" rel="noreferrer" class="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">
          Site oficial
        </a>
      }
    </article>
  `,
})
export class CoinDetailView {
  readonly data = input.required<CoinData>();
  readonly favorite = input(false);
  readonly toggleFavorite = output<void>();
  readonly back = output<void>();

  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  protected readonly detail = computed(() => this.data().detail);
  protected readonly formatPrice = formatPrice;
  protected readonly stats = computed(() => {
    const d = this.detail();
    return [
      { label: 'Valor de mercado', value: formatCompact(d.marketCap) },
      { label: 'Volume em 24h', value: formatCompact(d.volume) },
      { label: 'Máxima em 24h', value: formatPrice(d.high24h) },
      { label: 'Mínima em 24h', value: formatPrice(d.low24h) },
      { label: 'Recorde histórico', value: formatPrice(d.ath) },
      { label: 'Em circulação', value: `${formatSupply(d.circulatingSupply)} ${d.symbol}` },
    ];
  });

  constructor() {
    effect(() => {
      this.detail().id;
      this.title().nativeElement.focus();
    });
  }
}
