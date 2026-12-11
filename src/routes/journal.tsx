import { createFileRoute } from '@tanstack/react-router';
import { articles } from '@/features/studio/journal';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/journal')({ head: () => pageHead('Журнал', 'Советы о свете, цвете и планировке для спокойного дома.'), component: Journal });
function Journal() {
  return <main className="container studio-page"><section className="information-page"><PageIntro eyebrow="Inspire" title="Журнал" />{articles.map(a => <article key={a.slug} id={a.slug} className="panel mb-5"><h2 className="text-2xl text-primary">{a.title}</h2><p className="mt-2 text-sm text-muted-foreground">{a.lead}</p>{a.body.map(t => <p key={t} className="mt-3 text-sm leading-relaxed">{t}</p>)}</article>)}</section></main>;
}
