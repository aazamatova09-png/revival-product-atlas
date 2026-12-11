import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { Bookmark, Clock, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { articles, journalCategories, type Article } from '@/features/studio/journal';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/journal/')({
  validateSearch: z.object({ q: z.string().optional(), cat: z.string().optional() }),
  head: () => pageHead('Silent Journal — журнал о дизайне', 'Статьи о стилях, цвете, свете, планировке и архитектуре для спокойного дома.'),
  component: Journal,
});

export function Cover({ a, tall }: { a: Article; tall?: boolean }) {
  // Cover stripes are the article's palette — content data, not theme colors.
  return <div className={`article-cover ${tall ? 'h-64 md:h-full md:min-h-80' : 'h-36'}`} aria-hidden="true">{a.cover.map((c, i) => <span key={c} style={{ background: c, height: `${100 - i * 18}%` }} />)}</div>;
}

function Journal() {
  const s = Route.useSearch(); const navigate = Route.useNavigate();
  const { savedArticles, toggleArticle } = useInterior();
  const q = (s.q ?? '').trim().toLowerCase();
  const list = articles.filter(a => (!s.cat || a.category === s.cat) && (!q || `${a.title} ${a.lead} ${a.sections.map(x => x.paragraphs.join(' ')).join(' ')}`.toLowerCase().includes(q)));
  const featured = !q && !s.cat ? articles.find(a => a.featured) : undefined;
  const grid = featured ? list.filter(a => a !== featured) : list;
  const save = (a: Article) => { const on = savedArticles.includes(a.slug); return <Button size="sm" variant="choice" aria-pressed={on} aria-label={on ? 'Убрать из избранного' : 'Сохранить в избранное'} onClick={() => toggleArticle(a.slug)}><Bookmark className={on ? 'fill-primary text-primary' : ''} /></Button>; };

  return <main className="container studio-page"><PageIntro eyebrow="Silent Journal" title="Журнал" subtitle="Идеи о стилях, цвете, свете и архитектуре — и как применить их в вашей комнате." />
    <div className="panel mb-6 space-y-3">
      <label className="relative block"><Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" /><input aria-label="Поиск по журналу" className="form-input pl-9" placeholder="Japandi, свет, маленькая комната…" value={s.q ?? ''} onChange={e => void navigate({ to: '.', search: p => ({ ...p, q: e.target.value || undefined }), replace: true })} /></label>
      <div className="flex flex-wrap gap-2">{['', ...journalCategories].map(c => <Button key={c || 'all'} size="sm" variant="choice" data-selected={(s.cat ?? '') === c} aria-pressed={(s.cat ?? '') === c} onClick={() => void navigate({ to: '.', search: p => ({ ...p, cat: c || undefined }), replace: true })}>{c || 'Все'}</Button>)}</div>
    </div>
    {featured && <article className="panel mb-6 grid gap-6 md:grid-cols-2"><Cover a={featured} tall /><div className="flex flex-col justify-center"><p className="eyebrow">Рекомендуем · {featured.category}</p><h2 className="mt-2 text-3xl">{featured.title}</h2><p className="mt-3 text-muted-foreground">{featured.lead}</p><div className="mt-5 flex items-center gap-2"><Button asChild variant="compare"><Link to="/journal/$slug" params={{ slug: featured.slug }}>Читать статью</Link></Button>{save(featured)}<span className="ml-2 flex items-center gap-1 text-xs text-muted-foreground"><Clock size={13} />{featured.minutes} мин</span></div></div></article>}
    {grid.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{grid.map(a => <article key={a.slug} className="panel flex flex-col"><Cover a={a} /><p className="mt-4 text-xs text-primary">{a.category} · {a.minutes} мин</p><h3 className="mt-1 text-xl"><Link to="/journal/$slug" params={{ slug: a.slug }} className="hover:text-primary">{a.title}</Link></h3><p className="mt-2 flex-1 text-sm text-muted-foreground">{a.lead}</p><div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2"><Button asChild size="sm" variant="choice"><Link to="/journal/$slug" params={{ slug: a.slug }}>Читать</Link></Button>{save(a)}</div></article>)}</div>
      : <p className="text-center text-sm text-muted-foreground">Статей не найдено.</p>}
  </main>;
}
