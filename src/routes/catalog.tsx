import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ExternalLink, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { getCatalogue } from '@/features/interior/studio.functions';
import { categoryGroups, formatMoney, type CategoryGroup, type Product } from '@/features/interior/rules';
import { pageHead, PageIntro } from '@/features/interior/shell';

const catalogueQuery = queryOptions({ queryKey: ['catalogue'], queryFn: () => getCatalogue(), staleTime: 5 * 60_000 });
export const Route = createFileRoute('/catalog')({ head: () => pageHead('Каталог', 'Мебель, свет и декор из магазинов Казахстана с реальными ценами.'), loader: ({ context }) => context.queryClient.ensureQueryData(catalogueQuery), component: Catalog });
export function ProductCard({ p }: { p: Product }) {
  const { favorites, toggleFavorite } = useInterior();
  const fav = favorites.some(f => f.id === p.id);
  return <article className="panel flex flex-col"><p className="text-xs text-primary">{p.category} · {p.store}</p><h3 className="mt-2 text-lg">{p.name}</h3><p className="mt-1 flex-1 text-xs text-muted-foreground">{[p.color, p.style, p.size].filter(Boolean).join(' · ')}</p><p className="mt-3 text-lg">{formatMoney(p.price)}</p>
    <div className="mt-3 flex gap-2"><Button asChild size="sm" variant="outline" className="flex-1"><a href={p.url} target="_blank" rel="noopener noreferrer">В магазин <ExternalLink /></a></Button><Button size="sm" variant="choice" aria-pressed={fav} aria-label={fav ? 'Убрать из избранного' : 'В избранное'} onClick={() => toggleFavorite(p)}><Heart className={fav ? 'fill-primary text-primary' : ''} /></Button></div></article>;
}
function Catalog() {
  const { data } = useSuspenseQuery(catalogueQuery);
  const [group, setGroup] = useState<CategoryGroup | ''>('');
  if (!data.ok) return <main className="container studio-page"><PageIntro eyebrow="Inspire" title="Каталог" /><p role="alert" className="warning text-center">{data.error}</p></main>;
  const list = group ? data.products.filter(p => (categoryGroups[group] as readonly string[]).includes(p.category)) : data.products;
  return <main className="container studio-page"><PageIntro eyebrow="Inspire" title="Каталог" subtitle={`${data.products.length} товаров из Mebel.kz, Nuance Store и ARMADA.kz. Цены и наличие уточняйте в магазине.`} />
    <div className="option-row mb-6"><Button size="sm" variant="choice" data-selected={!group} onClick={() => setGroup('')}>Все</Button>{(Object.keys(categoryGroups) as CategoryGroup[]).map(g => <Button key={g} size="sm" variant="choice" data-selected={group === g} onClick={() => setGroup(g)}>{g}</Button>)}</div>
    <div className="tool-grid">{list.map(p => <ProductCard key={p.id} p={p} />)}</div></main>;
}
