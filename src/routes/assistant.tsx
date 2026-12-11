import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useRef, useState } from 'react';
import { Calculator, ImageIcon, Loader2, Paperclip, Plus, Send, ShoppingBag, Wand2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { chatWithDesigner } from '@/features/interior/studio.functions';
import { formatMoney } from '@/features/interior/rules';
import { readPhoto } from '@/features/interior/photo';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/assistant')({ head: () => pageHead('Silent Assistant — ИИ-дизайнер', 'Чат с ИИ-дизайнером: стиль, цвет, свет, планировка и реальные товары в рамках бюджета.'), component: Assistant });
const quick = ['Подбери цветовую гамму', 'Как расставить мебель?', 'Как улучшить освещение?', 'Как сэкономить на ремонте?'];

function Assistant() {
  const { project, input, update } = useInterior();
  const [text, setText] = useState(''); const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null); const logRef = useRef<HTMLDivElement>(null);
  const chat = useServerFn(chatWithDesigner);
  const bundle = project.selectedBundle != null ? project.analysis?.bundles[project.selectedBundle] : undefined;
  const context = [`Проект «${project.name}». Помещение: ${input.room}, город ${input.city}, бюджет ${formatMoney(input.budget)}, стиль ${input.customStyle || input.style}, масштаб «${input.updateScope}»`, input.area && `площадь ${input.area} м²`, project.analysis && `на фото: стиль ${project.analysis.style}; цвета ${project.analysis.colors}; свет ${project.analysis.lighting}`, project.palette && `палитра ${project.palette}`, bundle && `выбранный комплект «${bundle.title}»: ${bundle.products.map(p => `${p.name} (ID ${p.id}) — ${formatMoney(p.price)}, ${p.store}`).join('; ')}; итого ${formatMoney(bundle.total)}, остаток бюджета ${formatMoney(bundle.remaining)}`, project.estimate && `смета ремонта ${formatMoney(project.estimate.total)}`].filter(Boolean).join('. ').slice(0, 4000);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [project.chat.length, busy]);

  async function send(q = text.trim()) {
    if (!q || busy) return;
    const messages = [...project.chat, { role: 'user' as const, text: q, ...(photo ? { photo: true } : {}) }].slice(-30);
    const sentPhoto = photo;
    update({ chat: messages }); setText(''); setPhoto(''); setBusy(true); setError('');
    try { const r = await chat({ data: { messages: messages.map(m => ({ role: m.role, text: m.text })), context, budget: input.budget, ...(sentPhoto ? { photo: sentPhoto } : {}) } }); if (r.ok) update({ chat: [...messages, { role: 'assistant', text: r.text }] }); else setError(r.error); }
    catch { setError('ИИ-дизайнер сейчас недоступен. Попробуйте позже.'); } finally { setBusy(false); }
  }
  async function attach(file: File | undefined) {
    if (!file) return;
    try { setPhoto(await readPhoto(file)); } catch { setError('Выберите фото JPG, PNG или WebP.'); }
  }

  return <main className="container studio-page"><PageIntro eyebrow="Silent Assistant" title="ИИ-дизайнер" subtitle={bundle ? `Обсуждаем комплект «${bundle.title}» · бюджет ${formatMoney(input.budget)}` : `Советы по стилю, цвету и свету и реальные товары из каталога в пределах ${formatMoney(input.budget)}.`} />
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="choice"><Link to="/vision"><Wand2 />Визуализация</Link></Button>
        <Button asChild size="sm" variant="choice"><Link to="/match"><ShoppingBag />Подбор товаров</Link></Button>
        <Button asChild size="sm" variant="choice"><Link to="/budget"><Calculator />Калькулятор</Link></Button>
        <Button size="sm" variant="compare" className="ml-auto" disabled={busy || !project.chat.length} onClick={() => { update({ chat: [] }); setError(''); }}><Plus />Новый чат</Button>
      </div>
      <div className="panel">
        <div ref={logRef} className="chat-log" aria-live="polite">
          {project.chat.length ? project.chat.map((m, i) => <p key={i} className={`chat-bubble ${m.role}`}>{m.photo && <span className="mb-1 flex items-center gap-1 text-xs opacity-80"><ImageIcon size={13} />Фото приложено</span>}{renderText(m.text)}</p>)
            : <div className="m-auto max-w-md text-center text-sm text-muted-foreground"><p>Спросите что угодно о вашем интерьере. Я учитываю текущий проект и предлагаю только товары из нашего каталога.</p></div>}
          {busy && <p className="chat-bubble assistant"><Loader2 className="inline animate-spin" size={16} /> Думаю…</p>}
        </div>
        <div className="quick-prompts mt-4">{quick.map(q => <Button key={q} type="button" size="sm" variant="choice" disabled={busy} onClick={() => void send(q)}>{q}</Button>)}</div>
        {error && <p role="alert" className="warning mt-3">{error}</p>}
        {photo && <div className="mt-3 flex items-center gap-2"><img src={photo} alt="Прикреплённое фото" className="h-14 w-20 rounded-lg object-cover" /><button type="button" className="text-xs text-link" onClick={() => setPhoto('')}><X size={12} className="inline" /> Убрать</button></div>}
        <form className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2" onSubmit={e => { e.preventDefault(); void send(); }}>
          <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={e => { void attach(e.target.files?.[0]); e.target.value = ''; }} />
          <Button type="button" variant="choice" size="lg" aria-label="Прикрепить фото" onClick={() => fileRef.current?.click()}><Paperclip /></Button>
          <input className="form-input" aria-label="Ваш вопрос" value={text} maxLength={4000} onChange={e => setText(e.target.value)} placeholder="Ваш вопрос" />
          <Button type="submit" variant="compare" size="lg" disabled={busy || !text.trim()} aria-label="Отправить"><Send /></Button>
        </form>
      </div>
    </div>
  </main>;
}

// Bold-only Markdown: the assistant uses **text** for emphasis.
const renderText = (t: string) => t.split(/\*\*(.+?)\*\*/g).map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part.replace(/^#{1,4}\s+/gm, ''));
