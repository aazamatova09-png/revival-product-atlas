import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { submitConsultation } from '@/features/interior/studio.functions';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/consultation')({ head: () => pageHead('Оставить заявку', 'Оставьте заявку на консультацию по дизайну интерьера.'), component: Consultation });
function Consultation() {
  const { input, project } = useInterior();
  const [form, setForm] = useState({ name: '', phone: '', city: input.city, message: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle'); const [error, setError] = useState('');
  const submit = useServerFn(submitConsultation);
  async function send() {
    setState('busy'); setError('');
    const message = [form.message, project.name !== 'Новый проект' && `Проект: ${project.name}`].filter(Boolean).join('\n').slice(0, 2000);
    try { const r = await submit({ data: { ...form, message } }); if (r.ok) setState('done'); else { setError(r.error); setState('idle'); } }
    catch { setError('Проверьте имя и телефон и попробуйте ещё раз.'); setState('idle'); }
  }
  const field = (k: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <div className="field-group"><label className="field-label" htmlFor={`c-${k}`}>{label}</label><input id={`c-${k}`} className="form-input" value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} {...props} /></div>;
  return <main className="container studio-page"><PageIntro eyebrow="Realize" title="Оставить заявку" subtitle="Расскажите о проекте — мы свяжемся с вами." />
    <div className="panel mx-auto max-w-xl">{state === 'done' ? <p className="flex items-center gap-2 text-primary"><CheckCircle2 />Заявка отправлена. Спасибо!</p> :
      <form onSubmit={e => { e.preventDefault(); void send(); }}>{field('name', 'Имя', { required: true, maxLength: 100, autoComplete: 'name' })}{field('phone', 'Телефон', { required: true, type: 'tel', maxLength: 30, placeholder: '+7 700 000 00 00', autoComplete: 'tel' })}{field('city', 'Город', { maxLength: 100 })}
        <div className="field-group"><label className="field-label" htmlFor="c-message">Комментарий</label><textarea id="c-message" className="form-input min-h-28" maxLength={1800} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} /></div>
        {error && <p role="alert" className="warning form-error">{error}</p>}<Button type="submit" variant="compare" size="lg" className="w-full" disabled={state === 'busy'}>{state === 'busy' && <Loader2 className="animate-spin" />}Отправить заявку</Button></form>}</div>
  </main>;
}
