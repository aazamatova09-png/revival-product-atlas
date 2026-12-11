import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { visualizeRoom } from '@/features/interior/studio.functions';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/vision')({ head: () => pageHead('ИИ-визуализация', 'Посмотрите, как может выглядеть ваша комната в новом стиле.'), component: Vision });
function Vision() {
  const { project, input, update } = useInterior();
  const bundle = project.selectedBundle != null ? project.analysis?.bundles[project.selectedBundle] : undefined;
  const [prompt, setPrompt] = useState(() => [`Стиль: ${input.customStyle || input.style || 'на усмотрение дизайнера'}`, project.palette && `палитра: ${project.palette}`, bundle && `мебель: ${bundle.products.map(p => `${p.name} (${p.color})`).join(', ')}`].filter(Boolean).join('; '));
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const run = useServerFn(visualizeRoom);
  async function go() {
    setBusy(true); setError('');
    try { const r = await run({ data: { photo: input.photo, prompt } }); if (r.ok) update({ visuals: [r.image, ...project.visuals].slice(0, 4) }); else setError(r.error); }
    catch { setError('Визуализация сейчас недоступна. Попробуйте позже.'); } finally { setBusy(false); }
  }
  return <main className="container studio-page"><PageIntro eyebrow="Create" title="ИИ-визуализация" subtitle="Новый облик вашей комнаты по фотографии. Изображение — художественный ориентир, а не точная копия товаров." />
    {!input.photo ? <div className="panel text-center"><p className="mb-4 text-muted-foreground">Сначала загрузите фото комнаты в подборе интерьера.</p><Button asChild variant="compare"><Link to="/match">Загрузить фото</Link></Button></div> :
    <div className="grid gap-6 md:grid-cols-2"><div className="panel"><img src={input.photo} alt="Ваша комната" className="w-full rounded-xl" /><label className="field-label mt-4" htmlFor="vision-prompt">Что изменить</label><textarea id="vision-prompt" className="form-input min-h-28" value={prompt} maxLength={1500} onChange={e => setPrompt(e.target.value)} /><Button className="mt-4 w-full" variant="compare" size="lg" disabled={busy || prompt.trim().length < 3} onClick={() => void go()}>{busy ? <Loader2 className="animate-spin" /> : <Wand2 />}{busy ? 'Создаём визуализацию… до минуты' : 'Визуализировать интерьер'}</Button>{error && <p role="alert" className="warning mt-3">{error}</p>}</div>
      <div className="space-y-4">{project.visuals.length ? project.visuals.map((v, i) => <img key={i} src={v} alt={`Визуализация ${i + 1}`} className="w-full rounded-xl" />) : <div className="panel text-sm text-muted-foreground">Здесь появятся визуализации.</div>}</div></div>}
  </main>;
}
