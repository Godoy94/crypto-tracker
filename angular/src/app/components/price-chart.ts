import { Component, computed, input } from '@angular/core';
import { PricePoint, buildChart, formatPercent, formatPrice, trend } from '../crypto/crypto';

const WIDTH = 600;
const HEIGHT = 220;

@Component({
  selector: 'app-price-chart',
  template: `
    @if (chart(); as c) {
      <figure class="flex flex-col gap-2">
        <div class="flex justify-between text-xs text-slate-500">
          <span>Máx.: {{ formatPrice(c.max) }}</span>
          <span>7 dias</span>
        </div>
        <svg [attr.viewBox]="viewBox" class="h-56 w-full" role="img" [attr.aria-label]="summary()" preserveAspectRatio="none" data-testid="chart">
          <defs>
            <linearGradient id="area-gradiente" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" [attr.stop-color]="color()" stop-opacity="0.25" />
              <stop offset="100%" [attr.stop-color]="color()" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path [attr.d]="c.area" fill="url(#area-gradiente)" />
          <path [attr.d]="c.line" fill="none" [attr.stroke]="color()" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
        </svg>
        <figcaption class="flex justify-between text-xs text-slate-500">
          <span>Mín.: {{ formatPrice(c.min) }}</span>
          <span>Variação: {{ formatPercent(c.changePct) }}</span>
        </figcaption>
      </figure>
    } @else {
      <p class="text-sm text-slate-500">Sem dados suficientes para o gráfico.</p>
    }
  `,
})
export class PriceChart {
  readonly points = input.required<PricePoint[]>();

  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly chart = computed(() => buildChart(this.points(), WIDTH, HEIGHT));
  protected readonly color = computed(() => (trend(this.chart()?.changePct ?? 0) === 'down' ? '#dc2626' : '#059669'));
  protected readonly summary = computed(() => {
    const c = this.chart();
    return c
      ? `Preço nos últimos 7 dias: variação de ${formatPercent(c.changePct)}, mínimo de ${formatPrice(c.min)} e máximo de ${formatPrice(c.max)}.`
      : '';
  });
  protected readonly formatPrice = formatPrice;
  protected readonly formatPercent = formatPercent;
}
