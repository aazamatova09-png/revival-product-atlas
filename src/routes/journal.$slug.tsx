import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { ArrowLeft, Bookmark, Clock, MessageCircle, Palette, Sofa, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { articles, findArticle } from '@/features/studio/journal';
import { visionStyles } from '@/features/interior/vision';
import { pageHead } from '@/features/interior/shell';

export const Route = createFileRoute('/journal/$slug')({
  loader: ({ params }) => { const a = findArticle(params.slug); if (!a) throw notFound(); return { slug: a.slug }; },
  head: ({ loaderData }) => { const a = loaderData && findArticle(loaderData.slug); return a ? pageHead(a.title, a.lead) : { meta: [{ title: 'Статья не найдена — Silent Interior' }, { name: 'robots', content: 'noindex' }] }; },
  component: ArticlePage,
  notFoundComponent: () => <main className="container studio-page text-center"><h1 className="text-3xl">Статья не найдена</h1><Link to="/journal" className="text-link mt-4 inline-block">Все статьи</Link></main>,
  errorComponent: () => <main className="container studio-page text-center"><h1 className="text-3xl">Не удалось открыть статью</h1><Link to="/journal" className="text-link mt-4 inline-block">Все статьи</Link></main>,
});

function ArticlePage() {
  const { slug } = Route.useLoaderData();
  const a = findArticle(slug)!;
  const { savedArticles, toggleArticle, setInput, update } = useInterior();
  const saved = savedArticles.includes(a.slug);
  const style = visionStyles.find(s => a.title.toLowerCase().includes(s.toLowerCase()) || (s === 'Скандинавский' && a.slug === 'skandinavskiy'));
  const applyStyle = () => { if (style) setInput(i => ({ ...i, style, customStyle: '' })); };
  const related = articles.filter(x => x.slug !== a.slug && x.category === a.category).slice(0, 2);
  return <main className="container studio-page"><article className="mx-auto max-w-3xl">
    <Link to="/journal" className="text-link inline-flex items-center gap-1 text-sm"><ArrowLeft size={14} />Журнал</Link>
    <p className="eyebrow mt-6">{a.category}</p><h1 className="mt-2 text-4xl leading-tight">{a.title}</h1>
    <p className="mt-4 text-lg text-muted-foreground">{a.lead}</p>
    <div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground"><span className="flex items-center gap-1"><Clock size={14} />{a.minutes} мин чтения</span><Button size="sm" variant="choice" aria-pressed={saved} onClick={() => toggleArticle(a.slug)}><Bookmark className={saved ? 'fill-primary text-primary' : ''} />{saved ? 'В избранном' : 'В избранное'}</Button></div>
    {/* Cover stripes are the article's palette — content data, not theme colors. */}
    <div className="article-cover mt-6 h-56" aria-hidden="true">{a.cover.map((c, i) => <span key={c} style={{ background: c, height: `${100 - i * 18}%` }} />)}</div>
    <div className="article-body">{a.sections.map(s => <section key={s.heading}><h2>{s.heading}</h2>{s.paragraphs.map(p => <p key={p}>{p}</p>)}{s.list && <ul>{s.list.map(i => <li key={i}>{i}</li>)}</ul>}</section>)}</div>
    <section className="panel mt-10" aria-label="Применить идею"><h2 className="text-2xl text-primary">Применить идею</h2><p className="mt-1 text-sm text-muted-foreground">Перенесите идеи из статьи в свой проект.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button asChild variant="compare"><Link to="/vision" onClick={applyStyle}><Wand2 />Примерить стиль на моей комнате</Link></Button>
        <Button asChild variant="choice"><Link to="/match" onClick={applyStyle}><Sofa />Подобрать мебель</Link></Button>
        <Button asChild variant="choice"><Link to="/palette" onClick={() => update({ palette: `${a.title}: ${a.cover.join(', ')}` })}><Palette />Создать палитру</Link></Button>
        <Button asChild variant="choice"><Link to="/assistant"><MessageCircle />Обсудить с ИИ</Link></Button>
      </div></section>
    {!!related.length && <div className="mt-8"><p className="field-label">Читайте также</p><ul className="space-y-2">{related.map(r => <li key={r.slug}><Link to="/journal/$slug" params={{ slug: r.slug }} className="text-link">{r.title}</Link></li>)}</ul></div>}
  </article></main>;
}
