import { createFileRoute } from '@tanstack/react-router';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/palette')({ head: () => pageHead('Цветовые палитры', 'Готовые цветовые сочетания для стен, мебели и текстиля.'), component: PalettePage });
const palettes = [
  { name: 'Тихая мята', colors: ['#F5EFE6', '#CFEBE4', '#2F7F76', '#2B2F33'] },
  { name: 'Тёплая глина', colors: ['#F3E9DC', '#D9B99B', '#C4745A', '#5A4636'] },
  { name: 'Небо и лён', colors: ['#F7F4EE', '#DCE7EF', '#7FB3D5', '#34495E'] },
  { name: 'Japandi', colors: ['#EFE9E1', '#C9BBA7', '#8A7F72', '#2E2B28'] },
  { name: 'Оливковый сад', colors: ['#F2EFE4', '#C8CCA8', '#7D8452', '#3B3D2A'] },
  { name: 'Графит', colors: ['#EDEDEB', '#B9BBBD', '#5E6266', '#1F2124'] },
];
function PalettePage() {
  const { project, update } = useInterior();
  return <main className="container studio-page"><PageIntro eyebrow="Inspire" title="Цветовые палитры" subtitle="Выберите палитру — она сохранится в проекте и учтётся в визуализации и советах ИИ." />
    <div className="tool-grid">{palettes.map(p => { const active = project.palette === p.name; return <article key={p.name} className="panel">
      {/* Palette swatches are content data, not theme colors. */}
      <div className="swatch-row">{p.colors.map(c => <span key={c} style={{ background: c }} title={c} />)}</div>
      <h3 className="mt-4 text-xl">{p.name}</h3><p className="mt-1 text-xs text-muted-foreground">{p.colors.join(' · ')}</p>
      <Button className="mt-4 w-full" variant={active ? 'compare' : 'choice'} onClick={() => update({ palette: active ? null : p.name })}>{active && <Check />}{active ? 'Выбрана' : 'Выбрать'}</Button></article>; })}</div>
  </main>;
}
