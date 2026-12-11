import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Download, FolderPlus, Loader2, RotateCcw, ShoppingBag, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useInterior } from '@/features/interior/context';
import { visualizeRoom } from '@/features/interior/studio.functions';
import { effectiveKeep, keepOptions, visionModes, visionStyles, type KeepKey, type VisionMode } from '@/features/interior/vision';
import { Chips, PhotoPicker } from '@/features/interior/photo-picker';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/vision')({ head: () => pageHead('Silent Vision — ИИ-визуализация', 'Загрузите фото комнаты и посмотрите её в новом стиле: до и после.'), component: Vision });
type Style = typeof visionStyles[number];
const presetPalettes = ['Тёплые нейтральные: #F3EDE4, #D9C8B4, #A68A6D, #4A3F35', 'Тихая мята: #F5EFE6, #CFEBE4, #2F7F76, #2B2F33', 'Графит и лён: #EDEDEB, #CFC6B8, #5E6266, #1F2124'];

function Vision() {
  const { project, input, update, setInput } = useInterior();
  const [photo, setPhoto] = useState(input.photo);
  const [style, setStyle] = useState<Style>(() => (visionStyles as readonly string[]).includes(input.style ?? '') ? input.style as Style : 'Japandi');
  const [palette, setPalette] = useState(project.palette ?? '');
  const [mode, setMode] = useState<VisionMode>('Сохранить мебель');
  const [wishes, setWishes] = useState('');
  const [keep, setKeep] = useState<Record<KeepKey, boolean>>({ windows: true, doors: true, floor: true, walls: false, furniture: true });
  const [result, setResult] = useState<{ before: string; after: string } | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const run = useServerFn(visualizeRoom);
  const shownKeep = effectiveKeep(mode, keep);
  const paletteOptions = [...new Set([project.palette, ...project.palettes.map(p => `${p.name}: ${p.colors.join(', ')}`), ...presetPalettes].filter((p): p is string => !!p))];

  async function go() {
    if (!photo) { setError('Загрузите фото комнаты.'); return; }
    setBusy(true); setError('');
    try { const r = await run({ data: { photo, style, palette, mode, wishes, keep } }); if (r.ok) setResult({ before: photo, after: r.image }); else setError(r.error); }
    catch { setError('Визуализация сейчас недоступна. Попробуйте позже.'); } finally { setBusy(false); }
  }
  function saveToProject() {
    if (!result) return;
    update({ visuals: [result.after, ...project.visuals.filter(v => v !== result.after)].slice(0, 4) });
    if (!input.photo) setInput(i => ({ ...i, photo: result.before }));
    toast.success('Визуализация сохранена в проект');
  }

  return <main className="container studio-page"><PageIntro eyebrow="Silent Vision" title="ИИ-визуализация интерьера" subtitle="Новый облик вашей комнаты по фотографии — с сохранением окон, дверей и перспективы." />
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form className="panel space-y-5" onSubmit={e => { e.preventDefault(); void go(); }}>
        <PhotoPicker photo={photo} projectPhoto={input.photo} onChange={p => { setPhoto(p); setResult(null); }} />
        <Chips label="Стиль" options={visionStyles} value={style} onChange={setStyle} />
        <fieldset><legend className="field-label">Цветовая палитра</legend><div className="flex flex-col gap-2">
          {['', ...paletteOptions].map(p => <Button key={p || 'ai'} type="button" variant="choice" data-selected={palette === p} aria-pressed={palette === p} className="h-auto justify-start whitespace-normal py-2 text-left" onClick={() => setPalette(p)}>
            {p ? <><span className="flex shrink-0 overflow-hidden rounded">{(p.match(/#[0-9A-Fa-f]{6}/g) ?? []).map(c => <i key={c} className="block h-5 w-4" style={{ background: c }} />)}</span><span className="min-w-0 text-xs">{p.split(':')[0]}</span></> : <span className="text-xs">На усмотрение ИИ</span>}</Button>)}
        </div><Link to="/palette" className="mt-2 inline-block text-xs text-link">Создать свою палитру →</Link></fieldset>
        <Chips label="Режим" options={visionModes} value={mode} onChange={setMode} />
        <fieldset><legend className="field-label">Сохранить без изменений</legend><div className="grid grid-cols-2 gap-3">
          {(Object.keys(keepOptions) as KeepKey[]).map(k => { const locked = k === 'furniture' && mode !== 'Заменить мебель' && mode !== 'Полностью обновить интерьер' ? true : k === 'furniture' ? false : null;
            return <label key={k} className="flex items-center gap-2 text-sm capitalize"><Switch checked={shownKeep[k]} disabled={locked !== null} onCheckedChange={v => setKeep(s => ({ ...s, [k]: v }))} />{keepOptions[k]}</label>; })}
        </div></fieldset>
        <div><label className="field-label" htmlFor="vision-wishes">Пожелания</label><textarea id="vision-wishes" className="form-input min-h-24" maxLength={1000} value={wishes} onChange={e => setWishes(e.target.value)} placeholder="Например: больше тёплого света, льняные шторы, растения" /></div>
        <Button type="submit" className="w-full" variant="compare" size="lg" disabled={busy || !photo}>{busy ? <Loader2 className="animate-spin" /> : <Wand2 />}{busy ? 'Создаём визуализацию… до минуты' : 'Визуализировать'}</Button>
        {error && <p role="alert" className="warning">{error}</p>}
      </form>
      <section className="space-y-4" aria-label="Результат">
        {result ? <>
          <BeforeAfter before={result.before} after={result.after} />
          <p className="text-xs text-muted-foreground">Визуализация носит концептуальный характер: это художественный ориентир, а не точная копия товаров, материалов и размеров.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button asChild variant="choice"><a href={result.after} download="silent-vision.jpg"><Download />Скачать</a></Button>
            <Button variant="choice" disabled={busy} onClick={() => void go()}><RotateCcw />Повторить</Button>
            <Button variant="choice" onClick={saveToProject}><FolderPlus />Сохранить в проект</Button>
            <Button asChild variant="compare"><Link to="/match" onClick={() => { setInput(i => ({ ...i, style, customStyle: '', photo: i.photo || result.before })); if (palette) update({ palette }); }}><ShoppingBag />Подобрать похожие товары</Link></Button>
          </div></>
          : <div className="panel flex min-h-80 items-center justify-center text-center text-sm text-muted-foreground">{busy ? <span><Loader2 className="mx-auto mb-2 animate-spin" />Рисуем новый интерьер…</span> : 'Здесь появится сравнение «До и После».'}</div>}
        {!!project.visuals.length && <div><p className="field-label">Сохранено в проекте</p><div className="grid grid-cols-2 gap-2">{project.visuals.map((v, i) => <img key={i} src={v} alt={`Сохранённая визуализация ${i + 1}`} className="w-full rounded-lg" />)}</div></div>}
      </section>
    </div>
  </main>;
}

function BeforeAfter({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50);
  return <div className="before-after">
    <img src={after} alt="После" />
    <img src={before} alt="До" className="before" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
    <span className="ba-line" style={{ left: `${pos}%` }} aria-hidden="true" />
    <span className="ba-tag left-3">До</span><span className="ba-tag right-3">После</span>
    <input type="range" min={0} max={100} value={pos} onChange={e => setPos(Number(e.target.value))} aria-label="Сравнение до и после" />
  </div>;
}
