import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { z } from 'zod';
import { Loader2, ScanSearch, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useInterior } from '@/features/interior/context';
import { getCatalogue } from '@/features/interior/studio.functions';
import { roomMatch, type MatchCriterion } from '@/features/interior/insights.functions';
import { formatMoney, type Product } from '@/features/interior/rules';
import { pageHead, PageIntro } from '@/features/interior/shell';
import { ProductCard } from '@/features/interior/product-card';

const catalogueQuery = queryOptions({ queryKey: ['catalogue'], queryFn: () => getCatalogue(), staleTime: 5 * 60_000 });
const sorts = { popular: 'По умолчанию', cheap: 'Сначала дешевле', expensive: 'Сначала дороже', name: 'По названию' } as const;
const searchSchema = z.object({
  q: z.string().optional(), cat: z.string().optional(), color: z.string().optional(), style: z.string().optional(), store: z.string().optional(),
  min: z.number().optional().catch(undefined), max: z.number().optional().catch(undefined), sort: z.string().optional(),
});
export const Route = createFileRoute('/catalog')({
  validateSearch: searchSchema,
  head: () => pageHead('Silent Catalog — каталог мебели', 'Мебель, свет и декор из магазинов Казахстана с реальными ценами и ИИ-проверкой RoomMatch.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogueQuery),
  component: Catalog,
});
// Sheet style cells look like "Современный / минимализм (предположительно)"; the filter uses the first word group.
const styleKey = (s: string) => s.replace(/\(.*?\)/g, '').split('/')[0]?.trim() || 'Не указан';

function Catalog() {
  const { data } = useSuspenseQuery(catalogueQuery);
  const s = Route.useSearch(); const navigate = Route.useNavigate();
  const [matchFor, setMatchFor] = useState<Product | null>(null);
  const set = (patch: Partial<z.infer<typeof searchSchema>>) => void navigate({ to: '.', search: prev => ({ ...prev, ...patch }), replace: true });
  if (!data.ok) return <main className="container studio-page"><PageIntro eyebrow="Silent Catalog" title="Каталог" /><p role="alert" className="warning text-center">{data.error}</p></main>;
  const all = data.products;
  const uniq = (f: (p: Product) => string) => [...new Set(all.map(f).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
  const q = (s.q ?? '').trim().toLowerCase();
  let list = all.filter(p => (!q || `${p.name} ${p.category} ${p.color} ${p.store}`.toLowerCase().includes(q)) && (!s.cat || p.category === s.cat) && (!s.color || p.color === s.color) && (!s.style || styleKey(p.style) === s.style) && (!s.store || p.store === s.store) && (s.min == null || p.price >= s.min) && (s.max == null || p.price <= s.max));
  if (s.sort === 'cheap') list = [...list].sort((a, b) => a.price - b.price);
  if (s.sort === 'expensive') list = [...list].sort((a, b) => b.price - a.price);
  if (s.sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const select = (label: string, key: 'cat' | 'color' | 'style' | 'store', options: string[]) => <label className="text-xs">{label}<select className="form-input mt-1" value={s[key] ?? ''} onChange={e => set({ [key]: e.target.value || undefined })}><option value="">Все</option>{options.map(o => <option key={o}>{o}</option>)}</select></label>;
  const filtered = !!(s.q || s.cat || s.color || s.style || s.store || s.min != null || s.max != null);

  return <main className="container studio-page"><PageIntro eyebrow="Silent Catalog" title="Каталог" subtitle={`${all.length} товаров из ${uniq(p => p.store).join(', ')}. Цены и наличие уточняйте в магазине.`} />
    <div className="panel mb-6 space-y-3">
      <label className="relative block"><Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" /><input aria-label="Поиск по каталогу" className="form-input pl-9" placeholder="Диван, светильник, молочный…" value={s.q ?? ''} onChange={e => set({ q: e.target.value || undefined })} /></label>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {select('Категория', 'cat', uniq(p => p.category))}{select('Цвет', 'color', uniq(p => p.color))}{select('Стиль', 'style', uniq(p => styleKey(p.style)))}{select('Магазин', 'store', uniq(p => p.store))}
        <label className="text-xs">Цена от, ₸<input className="form-input mt-1" inputMode="numeric" value={s.min ?? ''} onChange={e => set({ min: e.target.value ? Number(e.target.value.replace(/\D/g, '')) : undefined })} /></label>
        <label className="text-xs">до, ₸<input className="form-input mt-1" inputMode="numeric" value={s.max ?? ''} onChange={e => set({ max: e.target.value ? Number(e.target.value.replace(/\D/g, '')) : undefined })} /></label>
        <label className="text-xs">Сортировка<select className="form-input mt-1" value={s.sort ?? 'popular'} onChange={e => set({ sort: e.target.value === 'popular' ? undefined : e.target.value })}>{Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>Найдено: {list.length}</span>{filtered && <button type="button" className="text-link" onClick={() => void navigate({ to: '.', search: {}, replace: true })}><X size={14} className="inline" /> Сбросить фильтры</button>}</div>
    </div>
    {list.length ? <div className="tool-grid">{list.map(p => <ProductCard key={p.id} p={p} onMatch={setMatchFor} />)}</div> : <p className="text-center text-sm text-muted-foreground">Ничего не найдено. Измените фильтры.</p>}
    <RoomMatchDialog product={matchFor} onClose={() => setMatchFor(null)} />
  </main>;
}

function RoomMatchDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { input, project } = useInterior();
  const run = useServerFn(roomMatch);
  const [state, setState] = useState<{ id: string; busy: boolean; criteria?: MatchCriterion[]; summary?: string; error?: string } | null>(null);
  const bundle = project.selectedBundle != null ? project.analysis?.bundles[project.selectedBundle] : undefined;
  const spent = (bundle?.total ?? 0) + project.items.filter(p => p.id !== product?.id && !bundle?.products.some(b => b.id === p.id)).reduce((t, p) => t + p.price, 0);
  async function check(p: Product) {
    setState({ id: p.id, busy: true });
    try {
      const r = await run({ data: { productId: p.id, ...(input.photo ? { photo: input.photo } : {}), room: input.room, style: input.customStyle || input.style || '', city: input.city, length: input.length, width: input.width, area: input.area, budget: input.budget, spent, palette: project.palette ?? '' } });
      setState(r.ok ? { id: p.id, busy: false, criteria: r.criteria, summary: r.summary } : { id: p.id, busy: false, error: r.error });
    } catch { setState({ id: p.id, busy: false, error: 'Оценка сейчас недоступна. Попробуйте позже.' }); }
  }
  const current = state?.id === product?.id ? state : null;
  return <Dialog open={!!product} onOpenChange={o => { if (!o) onClose(); }}>
    <DialogContent className="max-w-lg">{product && <>
      <DialogHeader><DialogTitle>RoomMatch · {product.name}</DialogTitle><DialogDescription>ИИ сравнит товар с фото и параметрами вашей комнаты: {input.room}, {input.customStyle || input.style || 'стиль не выбран'}{input.area ? `, ${input.area} м²` : ''}, бюджет {formatMoney(input.budget)}.</DialogDescription></DialogHeader>
      {!input.photo && <p className="text-xs text-muted-foreground">Фото комнаты не загружено — оценка будет точнее, если добавить его в <Link to="/match" className="text-link">подборе интерьера</Link>.</p>}
      {current?.criteria ? <div className="space-y-3">{current.criteria.map(c => <div key={c.name} className="rounded-lg border p-3"><div className="flex items-center justify-between gap-2"><strong>{c.name}</strong><span className="status-pill" data-status={c.status}>{c.status}</span></div><p className="mt-1 text-sm text-muted-foreground">{c.note}</p></div>)}<p className="text-sm"><strong>Вывод: </strong>{current.summary}</p></div>
        : <Button variant="compare" disabled={current?.busy} onClick={() => void check(product)}>{current?.busy ? <Loader2 className="animate-spin" /> : <ScanSearch />}{current?.busy ? 'Оцениваем…' : 'Проверить'}</Button>}
      {current?.error && <p role="alert" className="warning">{current.error}</p>}
    </>}</DialogContent>
  </Dialog>;
}
