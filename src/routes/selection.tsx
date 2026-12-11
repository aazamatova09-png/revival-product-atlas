import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, SlidersHorizontal, Palette, Shapes, Loader2, Layers3, ExternalLink, AlertTriangle, Wand2, MessageCircle, Calculator, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useInterior } from '@/features/interior/context';
import { analyzeRoom } from '@/features/interior/analyze.functions';
import { formatMoney, missingGroups, getRenovationPolicy } from '@/features/interior/rules';
import { toast } from 'sonner';
import { pageHead, PageIntro, Progress, EmptySession } from '@/features/interior/shell';
export const Route = createFileRoute('/selection')({ head: () => pageHead('Подборка для вашей комнаты', 'Анализ интерьера по фотографии и комплекты реальных товаров с ценами в тенге.'), component: Selection });
function Selection() {
  const { input, analysis, setAnalysis, setInput, update, saveProject } = useInterior();
  const requested = input.categories.filter(g => getRenovationPolicy(input.updateScope).catalogueGroups.includes(g));
  const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [open, setOpen] = useState<number | null>(null);
  const analyze = useServerFn(analyzeRoom);
  if (!analysis) return <main><EmptySession /></main>;
  const current = analysis;
  async function adjust(adjustment: 'Дешевле' | 'Другой цвет' | 'Другой стиль') {
    setBusy(adjustment); setError('');
    const previousIds = current.bundles.flatMap(b => b.products.map(p => p.id));
    try { const result = await analyze({ data: { ...input, adjustment, previousIds } }); if (!result.ok) { setError(result.error); return; } setAnalysis(result.analysis); setInput(c => ({ ...c, adjustment })); }
    catch { setError('Сейчас изменить подборку не удалось. Попробуйте позже.'); } finally { setBusy(''); }
  }
  const bundle = open === null ? null : current.bundles[open];
  return <main className="container"><Progress step={2} /><PageIntro eyebrow="Вдохновение для вашего дома" title="Подборка для вашей комнаты" subtitle={`${input.room} · ${input.city} · ${input.customStyle || input.style || 'Стиль на усмотрение ИИ'}`} />
    <section className="result-summary"><img className="result-photo" src={input.photo} alt="Ваша комната" /><div className="analysis-panel"><h2><Sparkles size={22} strokeWidth={1.5} />Что определил ИИ</h2><dl className="analysis-grid"><div><dt>Стиль на фото</dt><dd>{current.style}</dd></div><div><dt>Цвета</dt><dd>{current.colors}</dd></div><div><dt>Освещение</dt><dd>{current.lighting}</dd></div><div><dt>Ваш бюджет</dt><dd>{formatMoney(input.budget)}</dd></div></dl>
      {input.updateScope !== 'Дополнить интерьер' && <p className="text-sm leading-relaxed mt-4">{current.note}</p>}
      {!!current.bundles.length && <div className="adjustments">{([{ label: 'Дешевле', icon: SlidersHorizontal }, { label: 'Другой цвет', icon: Palette }, { label: 'Другой стиль', icon: Shapes }] as const).map(({ label, icon: Icon }) => <Button key={label} type="button" variant="choice" size="sm" disabled={!!busy} onClick={() => void adjust(label)}>{busy === label ? <Loader2 className="animate-spin" /> : <Icon />}{label}</Button>)}</div>}{error && <p role="alert" className="warning mt-3">{error}</p>}</div></section>
    <section className="bundle-grid" aria-label="Комплекты товаров">{current.bundles.map((b, i) => <article className="bundle-card" key={i}><span className="bundle-number"><Layers3 size={13} /> Комплект {i + 1} · {b.products.length} товаров</span><h3>{b.title}</h3><p className="bundle-description">{b.explanation}</p>
      <ul className="mt-3 space-y-1 text-sm">{b.products.map(p => <li key={p.id} className="flex justify-between gap-3"><span>{p.name}</span><span className="whitespace-nowrap">{formatMoney(p.price)}</span></li>)}</ul>
      <div className="bundle-money"><strong>{formatMoney(b.total)}</strong><p>Остаток бюджета: {formatMoney(b.remaining)}</p></div><Button variant="outline" onClick={() => setOpen(i)}>Смотреть товары <ExternalLink /></Button>
      {(() => { const miss = missingGroups(b.products, requested); return miss.length ? <p className="incomplete-warning" role="status"><AlertTriangle size={14} className="inline mr-1" /><strong>Комплект неполный.</strong> Не найдено: {miss.join(', ')}.</p> : null; })()}
      <div className="bundle-actions">
        <Button asChild variant="choice" size="sm"><Link to="/vision" onClick={() => update({ selectedBundle: i })}><Wand2 />Визуализировать интерьер</Link></Button>
        <Button asChild variant="choice" size="sm"><Link to="/assistant" onClick={() => update({ selectedBundle: i })}><MessageCircle />Обсудить с ИИ-дизайнером</Link></Button>
        <Button asChild variant="choice" size="sm"><Link to="/budget" onClick={() => update({ selectedBundle: i })}><Calculator />Рассчитать ремонт</Link></Button>
        <Button variant="choice" size="sm" onClick={() => { update({ selectedBundle: i }); saveProject(); toast.success('Проект сохранён в «Мои проекты»'); }}><Save />Сохранить проект</Button>
      </div></article>)}</section>
    <div className="result-bottom"><Link to="/match"><ArrowLeft size={15} /> Изменить фото и пожелания</Link>{!!current.bundles.length && <Button asChild variant="compare" size="lg"><Link to="/compare">Сравнить комплекты <ArrowRight /></Link></Button>}</div>
    <Dialog open={bundle != null} onOpenChange={o => { if (!o) setOpen(null); }}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{bundle?.title}</DialogTitle><DialogDescription>Итого {bundle && formatMoney(bundle.total)} · остаток {bundle && formatMoney(bundle.remaining)}</DialogDescription></DialogHeader>
      <ul className="space-y-3">{bundle?.products.map(p => <li key={p.id} className="border-b border-border pb-3"><strong>{p.name}</strong><p className="text-sm text-muted-foreground">{p.category} · {p.color} · {p.size} · {p.store}</p><p className="text-sm text-muted-foreground">Наличие: {p.availability || 'уточнить'}{p.checked && ` · цена проверена ${p.checked}`}</p><div className="mt-2 flex items-center justify-between"><span>{formatMoney(p.price)}</span><Button asChild size="sm" variant="outline"><a href={p.url} target="_blank" rel="noopener noreferrer">В магазин <ExternalLink /></a></Button></div></li>)}</ul>
      <p className="text-xs text-muted-foreground">Цены и наличие указаны по каталогу; уточняйте на сайте магазина.</p></DialogContent></Dialog></main>;
}
