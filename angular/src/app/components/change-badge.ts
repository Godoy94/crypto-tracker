import { Component, computed, input } from '@angular/core';
import { formatPercent, trend } from '../crypto/crypto';

const STYLES = { up: 'bg-emerald-100 text-emerald-800', down: 'bg-red-100 text-red-800', flat: 'bg-slate-100 text-slate-600' };
const ARROWS = { up: '▲', down: '▼', flat: '•' };

@Component({
  selector: 'app-change-badge',
  template: `
    <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums" [class]="style()">
      <span aria-hidden="true">{{ arrow() }}</span>
      @if (label()) {
        <span class="sr-only">{{ label() }}: </span>
      }
      {{ text() }}
    </span>
  `,
})
export class ChangeBadge {
  readonly value = input<number | null>(null);
  readonly label = input<string>('');
  protected readonly style = computed(() => STYLES[trend(this.value())]);
  protected readonly arrow = computed(() => ARROWS[trend(this.value())]);
  protected readonly text = computed(() => formatPercent(this.value()));
}
