import { createFileRoute, Link } from '@tanstack/react-router';
import { useInterior } from '@/features/interior/context';
import { pageHead, PageIntro } from '@/features/interior/shell';
import { articles } from '@/features/studio/journal';
import { ProductCard } from '@/features/interior/product-card';

export const Route = createFileRoute('/favorites')({ head: () => pageHead('Избранное', 'Понравившиеся товары из каталога Silent Interior.'), component: Favorites });
function Favorites() {
  const { favorites, savedArticles } = useInterior();
  const saved = articles.filter(a => savedArticles.includes(a.slug));
  return <main className="container studio-page"><PageIntro eyebrow="Личное пространство" title="Избранное" />{favorites.length ? <div className="tool-grid">{favorites.map(p => <ProductCard key={p.id} p={p} />)}</div> : <p className="text-center text-sm text-muted-foreground">Отмечайте товары сердечком в <Link to="/catalog" className="text-link">каталоге</Link>.</p>}
    {!!saved.length && <section className="mt-10"><h2 className="mb-4 text-2xl">Статьи</h2><div className="tool-grid">{saved.map(a => <Link key={a.slug} to="/journal/$slug" params={{ slug: a.slug }} className="tool-card"><p className="text-xs text-primary">{a.category}</p><h3>{a.title}</h3></Link>)}</div></section>}</main>;
}
