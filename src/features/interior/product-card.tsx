import { Check, ExternalLink, FolderPlus, Heart, ScanSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from './context';
import { formatMoney, type Product } from './rules';

export function ProductCard({ p, onMatch }: { p: Product; onMatch?: (p: Product) => void }) {
  const { favorites, toggleFavorite, project, toggleItem } = useInterior();
  const fav = favorites.some(f => f.id === p.id); const inProject = project.items.some(x => x.id === p.id);
  return <article className="panel flex flex-col"><p className="text-xs text-primary">{p.category} · {p.store}</p><h3 className="mt-2 text-lg">{p.name}</h3><p className="mt-1 flex-1 text-xs text-muted-foreground">{[p.color, p.style, p.size].filter(Boolean).join(' · ')}</p><p className="mt-3 text-lg">{formatMoney(p.price)}</p>
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2"><Button asChild size="sm" variant="outline"><a href={p.url} target="_blank" rel="noopener noreferrer">В магазин <ExternalLink /></a></Button>
      <Button size="sm" variant="choice" aria-pressed={inProject} aria-label={inProject ? 'Убрать из проекта' : 'Добавить в проект'} title={inProject ? 'В проекте' : 'В проект'} onClick={() => toggleItem(p)}>{inProject ? <Check className="text-primary" /> : <FolderPlus />}</Button>
      <Button size="sm" variant="choice" aria-pressed={fav} aria-label={fav ? 'Убрать из избранного' : 'В избранное'} onClick={() => toggleFavorite(p)}><Heart className={fav ? 'fill-primary text-primary' : ''} /></Button></div>
    {onMatch && <Button size="sm" variant="compare" className="mt-2" onClick={() => onMatch(p)}><ScanSearch />Подходит ли моей комнате?</Button>}</article>;
}

