import { createFileRoute, Link } from '@tanstack/react-router';
import { useInterior } from '@/features/interior/context';
import { pageHead, PageIntro } from '@/features/interior/shell';
import { ProductCard } from './catalog';

export const Route = createFileRoute('/favorites')({ head: () => pageHead('Избранное', 'Понравившиеся товары из каталога Silent Interior.'), component: Favorites });
function Favorites() {
  const { favorites } = useInterior();
  return <main className="container studio-page"><PageIntro eyebrow="Личное пространство" title="Избранное" />{favorites.length ? <div className="tool-grid">{favorites.map(p => <ProductCard key={p.id} p={p} />)}</div> : <p className="text-center text-sm text-muted-foreground">Отмечайте товары сердечком в <Link to="/catalog" className="text-link">каталоге</Link>.</p>}</main>;
}
