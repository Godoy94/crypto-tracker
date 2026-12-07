export function FavoriteStar({ name, active, onToggle }: { name: string; active: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={active ? `Remover ${name} das favoritas` : `Favoritar ${name}`}
      className={`rounded-full p-1.5 text-xl leading-none transition hover:scale-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${active ? 'text-amber-400' : 'text-slate-300 hover:text-amber-300'}`}
    >
      <span aria-hidden="true">{active ? '★' : '☆'}</span>
    </button>
  )
}
