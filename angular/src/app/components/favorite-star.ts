import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-favorite-star',
  template: `
    <button
      type="button"
      (click)="toggled.emit()"
      [attr.aria-pressed]="active()"
      [attr.aria-label]="active() ? 'Remover ' + name() + ' das favoritas' : 'Favoritar ' + name()"
      class="rounded-full p-1.5 text-xl leading-none transition hover:scale-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
      [class]="active() ? 'text-amber-400' : 'text-slate-300 hover:text-amber-300'"
    >
      <span aria-hidden="true">{{ active() ? '★' : '☆' }}</span>
    </button>
  `,
})
export class FavoriteStar {
  readonly name = input.required<string>();
  readonly active = input(false);
  readonly toggled = output<void>();
}
