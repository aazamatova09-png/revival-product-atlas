import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { estimateRenovation, formatMoney, renovationWorks, type RenovationWork } from '@/features/interior/rules';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/budget')({ head: () => pageHead('Калькулятор ремонта', 'Ориентировочная стоимость отделочных работ и мебели для вашей комнаты.'), component: Budget });
function Budget() {
  const { project, input, update } = useInterior();
  const bundle = project.selectedBundle != null ? project.analysis?.bundles[project.selectedBundle] : undefined;
  const [area, setArea] = useState(String(project.estimate?.area ?? input.area ?? ''));
  const [works, setWorks] = useState<RenovationWork[]>((project.estimate?.works as RenovationWork[]) ?? ['Покраска стен']);
  const a = Number(area.replace(',', '.'));
  const valid = Number.isFinite(a) && a > 0 && a <= 1000;
  const r = estimateRenovation(valid ? a : 0, works, bundle?.total ?? 0);
  return <main className="container studio-page"><PageIntro eyebrow="Plan" title="Калькулятор ремонта" subtitle="Ориентировочные расценки за м² площади пола. Точную стоимость уточняйте у подрядчика." />
    <div className="grid gap-6 md:grid-cols-2"><div className="panel"><label className="field-label" htmlFor="b-area">Площадь, м²</label><input id="b-area" className="form-input" inputMode="decimal" value={area} onChange={e => setArea(e.target.value)} placeholder="14.7" />
      <p className="field-label mt-5">Работы</p><div className="option-row">{(Object.keys(renovationWorks) as RenovationWork[]).map(w => <Button key={w} type="button" variant="choice" size="sm" data-selected={works.includes(w)} aria-pressed={works.includes(w)} onClick={() => setWorks(l => l.includes(w) ? l.filter(x => x !== w) : [...l, w])}>{w} · {formatMoney(renovationWorks[w])}/м²</Button>)}</div></div>
      <div className="panel"><h2 className="text-2xl text-primary">Смета</h2><dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between"><dt>Работы</dt><dd>{formatMoney(r.worksTotal)}</dd></div>
        <div className="flex justify-between"><dt>Мебель{bundle ? ` («${bundle.title}», по ценам таблицы)` : ''}</dt><dd>{formatMoney(r.furnitureTotal)}</dd></div>
        <div className="flex justify-between border-t pt-2 text-lg"><dt>Итого</dt><dd><strong>{formatMoney(r.total)}</strong></dd></div></dl>
        {!valid && <p className="warning mt-3">Укажите площадь от 0,1 до 1000 м².</p>}
        <Button className="mt-5 w-full" variant="compare" disabled={!valid} onClick={() => update({ estimate: { area: a, works, total: r.total } })}>Сохранить смету в проект</Button>
        {project.estimate && <p className="mt-2 text-xs text-muted-foreground">В проекте сохранено: {formatMoney(project.estimate.total)}</p>}</div></div>
  </main>;
}
