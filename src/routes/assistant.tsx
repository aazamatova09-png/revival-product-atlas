import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { chatWithDesigner } from '@/features/interior/studio.functions';
import { formatMoney } from '@/features/interior/rules';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/assistant')({ head: () => pageHead('ИИ-дизайнер', 'Задайте вопрос ИИ-дизайнеру о стиле, свете, цвете и планировке вашей комнаты.'), component: Assistant });
function Assistant() {
  const { project, input, update } = useInterior();
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const chat = useServerFn(chatWithDesigner);
  const bundle = project.selectedBundle != null ? project.analysis?.bundles[project.selectedBundle] : undefined;
  const context = [`Помещение: ${input.room}, город ${input.city}, бюджет ${formatMoney(input.budget)}, стиль ${input.customStyle || input.style}`, input.area && `площадь ${input.area} м²`, project.analysis && `на фото: стиль ${project.analysis.style}; цвета ${project.analysis.colors}; свет ${project.analysis.lighting}`, project.palette && `палитра ${project.palette}`, bundle && `выбранный комплект «${bundle.title}»: ${bundle.products.map(p => `${p.name} — ${formatMoney(p.price)}, ${p.store}`).join('; ')}; итого ${formatMoney(bundle.total)}`].filter(Boolean).join('. ').slice(0, 4000);
  async function send() {
    const q = text.trim(); if (!q) return;
    const messages = [...project.chat, { role: 'user' as const, text: q }].slice(-30);
    update({ chat: messages }); setText(''); setBusy(true); setError('');
    try { const r = await chat({ data: { messages, context } }); if (r.ok) update({ chat: [...messages, { role: 'assistant', text: r.text }] }); else setError(r.error); }
    catch { setError('ИИ-дизайнер сейчас недоступен. Попробуйте позже.'); } finally { setBusy(false); }
  }
  return <main className="container studio-page"><PageIntro eyebrow="Create" title="ИИ-дизайнер" subtitle={bundle ? `Обсуждаем комплект «${bundle.title}»` : 'Спросите о стиле, цвете, свете или планировке.'} />
    <div className="panel mx-auto max-w-3xl"><div className="chat-log" aria-live="polite">{project.chat.length ? project.chat.map((m, i) => <p key={i} className={`chat-bubble ${m.role}`}>{m.text}</p>) : <p className="text-sm text-muted-foreground">Например: «Какие шторы подойдут к этому дивану?»</p>}{busy && <p className="chat-bubble assistant"><Loader2 className="inline animate-spin" size={16} /> Думаю…</p>}</div>
      {error && <p role="alert" className="warning mt-3">{error}</p>}
      <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); void send(); }}><input className="form-input" aria-label="Ваш вопрос" value={text} maxLength={4000} onChange={e => setText(e.target.value)} placeholder="Ваш вопрос" /><Button type="submit" variant="compare" size="lg" disabled={busy || !text.trim()} aria-label="Отправить"><Send /></Button></form>
      {!!project.chat.length && <button type="button" className="mt-3 text-xs text-link" onClick={() => update({ chat: [] })}>Очистить чат</button>}</div>
  </main>;
}
