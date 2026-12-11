import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { getCatalogue } from '@/features/interior/studio.functions';
import { analyzeEstimate } from '@/features/interior/insights.functions';
import { formatMoney, type Product } from '@/features/interior/rules';
import { materialCost, num, priceUnits, roomGeometry, roomShapes, surfaces, surfaceSize, type Dims, type MaterialLine, type PriceUnit, type RoomShape, type Surface } from '@/features/interior/budget';
import { renderText } from '@/features/interior/rich-text';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/budget')({ head: () => pageHead('Silent Budget — калькулятор ремонта', 'Рассчитайте площадь комнаты, материалы с запасом и полную смету ремонта с мебелью.'), component: Budget });
const catalogueQuery = queryOptions({ queryKey: ['catalogue'], queryFn: () => getCatalogue(), staleTime: 5 * 60_000 });
// Sheet categories offered for each surface; surfaces without sheet items are entered manually.
const sheetCategories: Record<Surface, string[]> = { floor: ['Напольное покрытие', 'Плитка'], walls: ['Обои', 'Плитка'], ceiling: [], plinth: [] };
const defaults: Record<Surface, Omit<MaterialLine, 'surface'>> = {
  floor: { name: 'Ламинат', price: 6000, unit: 'уп.', coverage: 2.2, canVolume: 0, reserve: 10, layers: 1 },
  walls: { name: 'Краска интерьерная', price: 3500, unit: 'л', coverage: 10, canVolume: 2.7, reserve: 10, layers: 2 },
  ceiling: { name: 'Краска для потолка', price: 3000, unit: 'л', coverage: 9, canVolume: 2.7, reserve: 10, layers: 2 },
  plinth: { name: 'Плинтус МДФ', price: 1800, unit: 'м', coverage: 0, canVolume: 0, reserve: 7, layers: 1 },
};
const shapeIcon: Record<RoomShape, string> = {
  square: 'M6 6h28v28H6z', rect: 'M3 9h34v22H3z', l: 'M4 4h32v14H20v18H4z', u: 'M4 4h32v32H26V18H14v18H4z',
  cut: 'M4 4h22l10 10v22H4z', trap: 'M10 6h20l7 28H3z', poly: 'M20 3l16 11-6 21H10L4 14z', manual: 'M8 30l4-12 16-12 4 4-16 12zM6 34h28',
};

function Budget() {
  const { project, input, update } = useInterior();
  const [step, setStep] = useState<1 | 2>(1);
  const [shape, setShape] = useState<RoomShape>('rect');
  const [raw, setRaw] = useState<Record<string, string>>(() => ({ a: input.length ? String(input.length) : '', b: input.width ? String(input.width) : '' }));
  const [pointsText, setPointsText] = useState('0;0\n4;0\n4;3\n0;3');
  const [height, setHeight] = useState('2,7');
  const [openings, setOpenings] = useState([{ kind: 'Окно', width: '1,5', height: '1,4', count: '1' }, { kind: 'Дверь', width: '0,8', height: '2,0', count: '1' }]);
  const [lines, setLines] = useState<MaterialLine[]>(() => (Object.keys(defaults) as Surface[]).map(s => ({ surface: s, ...defaults[s] })));
  const [works, setWorks] = useState(''); const [extra, setExtra] = useState('');
  const [ai, setAi] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const analyze = useServerFn(analyzeEstimate);
  const catalogue = useQuery({ ...catalogueQuery, enabled: step === 2 });

  const dims: Dims = Object.fromEntries(Object.entries(raw).flatMap(([k, v]) => { const n = num(v); return n == null ? [] : [[k, n]]; }));
  const points = pointsText.split('\n').flatMap(l => { const [x, y] = l.split(/[;\s]+/).map(v => num(v)); return x != null && y != null ? [[x, y] as [number, number]] : []; });
  const geo = roomGeometry(shape, dims, num(height) ?? 0, openings.map(o => ({ width: num(o.width) ?? 0, height: num(o.height) ?? 0, count: num(o.count) ?? 0 })), points);

  const bundle = project.selectedBundle != null ? project.analysis?.bundles[project.selectedBundle] : undefined;
  const furniture = (bundle?.total ?? 0) + project.items.filter(p => !bundle?.products.some(b => b.id === p.id)).reduce((s, p) => s + p.price, 0);
  const priced = useMemo(() => lines.map(l => ({ l, r: geo ? materialCost(surfaceSize(geo, l.surface), l) : null })), [lines, geo]);
  const materials = priced.reduce((s, x) => s + (x.r?.cost ?? 0), 0);
  const total = materials + furniture + (num(works) ?? 0) + (num(extra) ?? 0);
  const diff = input.budget - total;

  const setLine = (i: number, patch: Partial<MaterialLine>) => setLines(ls => ls.map((l, j) => j === i ? { ...l, ...patch } : l));
  function summary() {
    return [`Бюджет: ${formatMoney(input.budget)}. Помещение: ${input.room}, город ${input.city}.`,
      geo && `Геометрия: пол ${geo.floor} м², периметр ${geo.perimeter} м, потолок ${geo.ceiling} м², стены чистые ${geo.walls} м² (проёмы ${geo.openings} м²), высота ${height} м.`,
      ...priced.map(({ l, r }) => `${surfaces[l.surface]}: ${l.name}, ${l.price} ${priceUnits[l.unit]}${l.unit === 'л' ? `, расход ${l.coverage} м²/л, слоёв ${l.layers}` : l.unit === 'уп.' ? `, ${l.coverage} ${l.surface === 'plinth' ? 'м' : 'м²'}/уп.` : ''}, запас ${l.reserve}% → ${r ? `${r.label}, ${formatMoney(r.cost)}` : 'не рассчитано'}.`),
      `Материалы итого: ${formatMoney(materials)}. Мебель: ${formatMoney(furniture)}${bundle ? ` (комплект «${bundle.title}»)` : ''}. Работы: ${formatMoney(num(works) ?? 0)}. Доп. расходы: ${formatMoney(num(extra) ?? 0)}. Всего: ${formatMoney(total)}.`].filter(Boolean).join('\n');
  }
  async function runAi() {
    setBusy(true); setError('');
    try { const r = await analyze({ data: { summary: summary() } }); if (r.ok) setAi(r.text); else setError(r.error); }
    catch { setError('Анализ сейчас недоступен. Попробуйте позже.'); } finally { setBusy(false); }
  }

  return <main className="container studio-page"><PageIntro eyebrow="Silent Budget" title="Калькулятор ремонта" subtitle="Точная геометрия комнаты, материалы с запасом и полная смета вместе с мебелью." />
    <div className="mb-6 flex justify-center gap-2" role="tablist">{[[1, '1. Геометрия'], [2, '2. Материалы и смета']].map(([n, t]) => <Button key={n} role="tab" aria-selected={step === n} variant="choice" data-selected={step === n} onClick={() => setStep(n as 1 | 2)}>{t}</Button>)}</div>
    {step === 1 ? <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="panel space-y-6">
        <fieldset><legend className="field-label">Форма комнаты</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(roomShapes) as RoomShape[]).map(s => <button key={s} type="button" aria-pressed={shape === s} className={`shape-card ${shape === s ? 'active' : ''}`} onClick={() => setShape(s)}><svg viewBox="0 0 40 40" aria-hidden="true"><path d={shapeIcon[s]} /></svg><span>{roomShapes[s].label}</span></button>)}
        </div></fieldset>
        <fieldset><legend className="field-label">Размеры, м</legend>
          {shape === 'poly' ? <><label className="text-xs text-muted-foreground" htmlFor="pts">Координаты углов по порядку обхода, «x;y» на строку</label><textarea id="pts" className="form-input mt-1 min-h-32 font-mono" value={pointsText} onChange={e => setPointsText(e.target.value)} /></>
            : <div className="grid gap-3 sm:grid-cols-2">{roomShapes[shape].fields.map(([k, label]) => <label key={k} className="text-sm">{label}<input className="form-input mt-1" inputMode="decimal" value={raw[k] ?? ''} placeholder="0,00" onChange={e => setRaw(r => ({ ...r, [k]: e.target.value }))} /></label>)}</div>}
          <label className="mt-3 block text-sm">Высота потолка, м<input className="form-input mt-1" inputMode="decimal" value={height} onChange={e => setHeight(e.target.value)} /></label>
        </fieldset>
        <fieldset><legend className="field-label">Проёмы (окна и двери)</legend><div className="space-y-2">
          {openings.map((o, i) => <div key={i} className="grid grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))_auto] items-end gap-2 text-xs">
            <select aria-label="Тип проёма" className="form-input" value={o.kind} onChange={e => setOpenings(os => os.map((x, j) => j === i ? { ...x, kind: e.target.value } : x))}><option>Окно</option><option>Дверь</option><option>Арка</option></select>
            {(['width', 'height', 'count'] as const).map(f => <label key={f}>{f === 'width' ? 'Ширина' : f === 'height' ? 'Высота' : 'Кол-во'}<input className="form-input mt-1" inputMode="decimal" value={o[f]} onChange={e => setOpenings(os => os.map((x, j) => j === i ? { ...x, [f]: e.target.value } : x))} /></label>)}
            <Button size="icon" variant="ghost" aria-label="Удалить проём" onClick={() => setOpenings(os => os.filter((_, j) => j !== i))}><Trash2 /></Button></div>)}
          <Button size="sm" variant="choice" onClick={() => setOpenings(os => [...os, { kind: 'Окно', width: '', height: '', count: '1' }])}><Plus />Добавить проём</Button>
        </div></fieldset>
      </div>
      <aside className="panel self-start lg:sticky lg:top-24"><h2 className="text-2xl text-primary">Расчёт</h2>
        {geo ? <dl className="mt-4 space-y-2 text-sm">{([['Площадь пола', `${geo.floor} м²`], ['Периметр', `${geo.perimeter} м`], ['Площадь потолка', `${geo.ceiling} м²`], ['Стены всего', `${geo.grossWalls} м²`], ['Проёмы', `− ${geo.openings} м²`], ['Чистая площадь стен', `${geo.walls} м²`]] as const).map(([k, v], i) => <div key={k} className={`flex justify-between ${i === 5 ? 'border-t pt-2 text-base font-semibold' : ''}`}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          : <p className="warning mt-3">Заполните размеры и высоту потолка. Вырез или срез должен быть меньше общих размеров.</p>}
        <Button className="mt-5 w-full" variant="compare" disabled={!geo} onClick={() => setStep(2)}>Материалы и смета <ArrowRight /></Button></aside>
    </div>
    : !geo ? <div className="panel text-center"><p className="mb-4">Сначала укажите размеры комнаты.</p><Button variant="compare" onClick={() => setStep(1)}><ArrowLeft />К геометрии</Button></div>
    : <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="space-y-4">
        {catalogue.data && !catalogue.data.ok && <p className="warning">{catalogue.data.error} Можно ввести материалы вручную.</p>}
        {priced.map(({ l, r }, i) => { const options: Product[] = catalogue.data?.ok ? catalogue.data.products.filter(p => sheetCategories[l.surface].includes(p.category)) : [];
          const isPlinth = l.surface === 'plinth';
          return <section key={l.surface} className="panel space-y-3" aria-label={surfaces[l.surface]}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2"><h2 className="text-xl">{surfaces[l.surface]} <small className="text-sm text-muted-foreground">· {surfaceSize(geo, l.surface)} {isPlinth ? 'пог. м' : 'м²'}</small></h2><strong className="text-primary">{r ? formatMoney(r.cost) : '—'}</strong></div>
            {options.length > 0 && <label className="block text-sm">Из каталога<select className="form-input mt-1" value={l.productId ?? ''} onChange={e => { const p = options.find(o => o.id === e.target.value); if (p) setLine(i, { productId: p.id, name: p.name, price: p.price, unit: 'м²' }); else setLines(ls => ls.map((x, j) => { if (j !== i) return x; const { productId: _id, ...rest } = x; return rest; })); }}><option value="">Ручной ввод</option>{options.map(p => <option key={p.id} value={p.id}>{p.name} — {formatMoney(p.price)} ({p.store})</option>)}</select></label>}
            {l.productId && <p className="text-xs text-muted-foreground">Цена из таблицы; проверьте, за что она указана (м² или упаковку), и выберите единицу ниже.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm sm:col-span-2">Материал<input className="form-input mt-1" value={l.name} maxLength={120} onChange={e => setLine(i, { name: e.target.value })} /></label>
              <label className="text-sm">Цена<input className="form-input mt-1" inputMode="decimal" value={String(l.price)} onChange={e => setLine(i, { price: num(e.target.value) ?? 0 })} /></label>
              <label className="text-sm">Единица цены<select className="form-input mt-1" value={l.unit} onChange={e => setLine(i, { unit: e.target.value as PriceUnit })}>{(Object.keys(priceUnits) as PriceUnit[]).filter(u => isPlinth ? u === 'м' || u === 'уп.' : u !== 'м').map(u => <option key={u} value={u}>{priceUnits[u]}</option>)}</select></label>
              {l.unit === 'л' && <><label className="text-sm">Расход, м²/л<input className="form-input mt-1" inputMode="decimal" value={String(l.coverage)} onChange={e => setLine(i, { coverage: num(e.target.value) ?? 0 })} /></label>
                <label className="text-sm">Объём банки, л<input className="form-input mt-1" inputMode="decimal" value={String(l.canVolume)} onChange={e => setLine(i, { canVolume: num(e.target.value) ?? 0 })} /></label>
                <label className="text-sm">Слоёв краски<input className="form-input mt-1" inputMode="numeric" value={String(l.layers)} onChange={e => setLine(i, { layers: num(e.target.value) ?? 1 })} /></label></>}
              {l.unit === 'уп.' && <label className="text-sm">В упаковке, {isPlinth ? 'м' : 'м²'}/уп.<input className="form-input mt-1" inputMode="decimal" value={String(l.coverage)} onChange={e => setLine(i, { coverage: num(e.target.value) ?? 0 })} /></label>}
              <label className="text-sm">Запас, %<input className="form-input mt-1" inputMode="decimal" value={String(l.reserve)} onChange={e => setLine(i, { reserve: num(e.target.value) ?? 0 })} /></label>
            </div>
            <p className="text-xs text-muted-foreground">{r ? `Нужно: ${r.label}` : 'Укажите расход больше нуля.'}</p>
          </section>; })}
      </div>
      <aside className="panel self-start lg:sticky lg:top-24"><h2 className="text-2xl text-primary">Итоговая смета</h2>
        <dl className="mt-4 space-y-2 text-sm">
          {priced.map(({ l, r }) => <div key={l.surface} className="flex justify-between gap-3"><dt className="min-w-0 truncate">{surfaces[l.surface]} · {l.name}</dt><dd className="shrink-0">{formatMoney(r?.cost ?? 0)}</dd></div>)}
          <div className="flex justify-between gap-3"><dt>Мебель {bundle ? `(«${bundle.title}»)` : ''}{project.items.length ? ` + ${project.items.length} из каталога` : ''}</dt><dd className="shrink-0">{formatMoney(furniture)}</dd></div>
          {!bundle && !project.items.length && <p className="text-xs text-muted-foreground">Выберите комплект в <Link to="/match" className="text-link">Silent Match</Link> или добавьте товары из <Link to="/catalog" className="text-link">каталога</Link>.</p>}
        </dl>
        <label className="mt-4 block text-sm">Стоимость работ, ₸<input className="form-input mt-1" inputMode="decimal" value={works} placeholder="0" onChange={e => setWorks(e.target.value)} /></label>
        <label className="mt-3 block text-sm">Доп. расходы (доставка, вывоз мусора), ₸<input className="form-input mt-1" inputMode="decimal" value={extra} placeholder="0" onChange={e => setExtra(e.target.value)} /></label>
        <div className="mt-4 flex justify-between border-t pt-3 text-lg"><span>Итого</span><strong>{formatMoney(total)}</strong></div>
        <div className="flex justify-between text-sm"><span>Бюджет проекта</span><span>{formatMoney(input.budget)}</span></div>
        <p className={`mt-2 rounded-lg p-2 text-sm ${diff >= 0 ? 'bg-mint' : 'warning'}`}>{diff >= 0 ? `В бюджете, остаток ${formatMoney(diff)}` : `Превышение бюджета на ${formatMoney(-diff)}`}</p>
        <div className="mt-4 grid gap-2">
          <Button variant="compare" disabled={busy} onClick={() => void runAi()}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles />}Анализ сметы от ИИ</Button>
          <Button variant="choice" onClick={() => { update({ estimate: { area: geo.floor, works: lines.map(l => `${surfaces[l.surface]}: ${l.name}`), total } }); toast.success('Смета сохранена в проект'); }}><Save />Сохранить смету в проект</Button>
        </div>
        {error && <p role="alert" className="warning mt-3">{error}</p>}
        {ai && <div className="mt-4 rounded-lg bg-mint p-3 text-sm leading-relaxed whitespace-pre-wrap" aria-live="polite">{renderText(ai)}</div>}
      </aside>
    </div>}
  </main>;
}
