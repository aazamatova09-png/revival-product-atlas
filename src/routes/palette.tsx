import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Bookmark, Loader2, Palette, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { generatePalettes, type GeneratedPalette } from '@/features/interior/studio.functions';
import { visionStyles } from '@/features/interior/vision';
import { Chips, PhotoPicker } from '@/features/interior/photo-picker';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/palette')({ head: () => pageHead('Silent Palette — генератор палитр', 'ИИ подберёт три цветовые палитры для вашей комнаты по правилу 60–30–10.'), component: PalettePage });
const moods = ['Спокойная', 'Уютная', 'Свежая', 'Тёплая', 'Строгая', 'Яркая'] as const;
type Style = typeof visionStyles[number];
// Text on a swatch: dark on light colors, light on dark ones.
const ink = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? '#1F2124' : '#FFFFFF'; };
const asText = (p: GeneratedPalette) => `${p.name}: ${p.colors.map(c => c.hex).join(', ')}`;

function PalettePage() {
  const { project, input, update, setInput } = useInterior();
  const navigate = useNavigate();
  const [photo, setPhoto] = useState(input.photo);
  const [style, setStyle] = useState<Style>(() => (visionStyles as readonly string[]).includes(input.style ?? '') ? input.style as Style : 'Japandi');
  const [mood, setMood] = useState<typeof moods[number]>('Спокойная');
  const [favorite, setFavorite] = useState('');
  const [result, setResult] = useState<{ currentColors: string; palettes: GeneratedPalette[] } | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const run = useServerFn(generatePalettes);

  async function go() {
    setBusy(true); setError('');
    try { const r = await run({ data: { ...(photo ? { photo } : {}), style, mood, favorite } }); if (r.ok) setResult(r); else setError(r.error); }
    catch { setError('Генератор палитр сейчас недоступен. Попробуйте позже.'); } finally { setBusy(false); }
  }
  async function copy(hex: string) { try { await navigator.clipboard.writeText(hex); toast.success(`${hex} скопирован`); } catch { toast.error('Не удалось скопировать'); } }
  const save = (p: GeneratedPalette) => { update({ palettes: [{ name: p.name, colors: p.colors.map(c => c.hex) }, ...project.palettes.filter(x => x.name !== p.name)].slice(0, 12) }); toast.success('Палитра сохранена в проект'); };

  return <main className="container studio-page"><PageIntro eyebrow="Silent Palette" title="Генератор цветовых палитр" subtitle="ИИ изучит цвета вашей комнаты и предложит три палитры с ролями оттенков и правилом 60–30–10." />
    <div className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <form className="panel space-y-5 self-start" onSubmit={e => { e.preventDefault(); void go(); }}>
        <PhotoPicker photo={photo} projectPhoto={input.photo} onChange={setPhoto} label="Фото комнаты (необязательно)" />
        <Chips label="Стиль" options={visionStyles} value={style} onChange={setStyle} />
        <Chips label="Атмосфера" options={moods} value={mood} onChange={setMood} />
        <div><label className="field-label" htmlFor="fav">Любимый цвет</label><div className="flex gap-2"><input type="color" aria-label="Выбрать цвет" className="h-11 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-card" value={/^#[0-9a-fA-F]{6}$/.test(favorite) ? favorite : '#7FB3A8'} onChange={e => setFavorite(e.target.value.toUpperCase())} /><input id="fav" className="form-input" maxLength={60} value={favorite} onChange={e => setFavorite(e.target.value)} placeholder="Например: шалфейный или #7FB3A8" /></div></div>
        <Button type="submit" className="w-full" variant="compare" size="lg" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles />}{busy ? 'Подбираем оттенки…' : 'Создать палитры'}</Button>
        {error && <p role="alert" className="warning">{error}</p>}
      </form>
      <section className="space-y-5" aria-label="Палитры">
        {result ? <>
          <div className="panel"><p className="field-label">Текущие цвета комнаты</p><p className="text-sm">{result.currentColors}</p></div>
          {result.palettes.map(p => <article key={p.name} className="panel">
            <h2 className="text-xl">{p.name}</h2><p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
            {/* Palette swatches are content data, not theme colors. */}
            <div className="mt-4 flex overflow-hidden rounded-xl">{p.colors.map(c => <button key={c.hex + c.role} type="button" className="hex-swatch" style={{ background: c.hex, color: ink(c.hex) }} onClick={() => void copy(c.hex)} aria-label={`Скопировать ${c.hex}`} title="Нажмите, чтобы скопировать">{c.hex}</button>)}</div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">{p.colors.map(c => <li key={c.hex + c.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-sm"><span className="h-6 w-6 rounded-md border border-border" style={{ background: c.hex }} /><span className="min-w-0"><strong className="block truncate">{c.name}</strong><small className="text-muted-foreground">{c.role}</small></span><span className="style-tag">{c.share}</span></li>)}</ul>
            <p className="mt-4 rounded-lg bg-mint p-3 text-sm"><strong>60–30–10: </strong>{p.rule}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <Button variant="compare" onClick={() => { update({ palette: asText(p) }); void navigate({ to: '/vision' }); }}><Wand2 />Применить в визуализации</Button>
              <Button asChild variant="choice"><Link to="/match" onClick={() => { update({ palette: asText(p) }); setInput(i => ({ ...i, style, customStyle: '' })); }}><ShoppingBag />Подобрать товары</Link></Button>
              <Button variant="choice" onClick={() => save(p)}><Bookmark />Сохранить палитру</Button>
            </div>
          </article>)}
        </> : <div className="panel flex min-h-60 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground"><Palette size={32} strokeWidth={1.4} />{busy ? 'ИИ анализирует цвета…' : 'Здесь появятся три палитры для вашей комнаты.'}</div>}
        {!!project.palettes.length && <div className="panel"><p className="field-label">Сохранённые палитры</p><ul className="space-y-3">{project.palettes.map(p => <li key={p.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><span className="min-w-0"><span className="flex h-6 overflow-hidden rounded">{p.colors.map(c => <i key={c} className="flex-1" style={{ background: c }} />)}</span><small className="mt-1 block truncate">{p.name}</small></span><Button size="sm" variant={project.palette?.startsWith(p.name + ':') ? 'compare' : 'choice'} onClick={() => update({ palette: `${p.name}: ${p.colors.join(', ')}` })}>{project.palette?.startsWith(p.name + ':') ? 'Активна' : 'Сделать активной'}</Button></li>)}</ul></div>}
      </section>
    </div>
  </main>;
}
