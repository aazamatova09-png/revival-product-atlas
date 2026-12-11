import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { formatMoney } from '@/features/interior/rules';
import { pageHead, PageIntro, Progress, EmptySession } from '@/features/interior/shell';
export const Route = createFileRoute('/compare')({ head: () => pageHead('Сравнение комплектов', 'Сравните комплекты по сумме, остатку бюджета, категориям и составу.'), component: Compare });
function Compare() {
  const { analysis } = useInterior();
  if (!analysis) return <main><EmptySession /></main>;
  const b = analysis.bundles;
  const rows = [
    { label: 'Общая сумма', values: b.map(x => formatMoney(x.total)) },
    { label: 'Остаток бюджета', values: b.map(x => formatMoney(x.remaining)) },
    { label: 'Категории', values: b.map(x => [...new Set(x.products.map(p => p.category))].join(', ')) },
    { label: 'Товары', values: b.map(x => x.products.map(p => p.name).join('; ')) },
    { label: 'Почему', values: b.map(x => x.explanation) },
  ];
  return <main className="container"><Progress step={3} /><PageIntro eyebrow="Выбор без спешки" title="Сравнение комплектов" subtitle="Найдите своё." /><div className="comparison-scroll" tabIndex={0} aria-label="Таблица сравнения, прокрутка по горизонтали"><table className="comparison-table"><thead><tr><th>Ваши варианты</th>{b.map((x, i) => <th key={i}>Комплект {i + 1}<strong>{x.title}</strong></th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th>{row.values.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody></table></div><div className="mt-7 flex justify-center"><Button asChild variant="hero" size="lg"><Link to="/selection"><ArrowLeft /> Вернуться к подборке</Link></Button></div><p className="comparison-note">Цены и наличие проверяются на сайте магазина.</p></main>;
}
