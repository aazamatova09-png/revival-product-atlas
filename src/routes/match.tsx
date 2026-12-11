import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useRef, useState } from 'react';
import { ArrowRight, ImagePlus, ShieldCheck, Loader2, Sofa, BedDouble, CookingPot, Lamp, Layers, Table, Armchair, Archive, Flower2, Bath, Baby, BriefcaseBusiness, DoorOpen, Utensils, Shapes, Sparkles, PaintRoller, Layers3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { analyzeRoom } from '@/features/interior/analyze.functions';
import { pageHead, PageIntro, Progress } from '@/features/interior/shell';
import { calculateArea, roomTypes, styleOptions, type RoomInput, type RoomType, type StyleOption, type UpdateScope } from '@/features/interior/rules';

export const Route = createFileRoute('/match')({
  head: () => pageHead('Расскажите о комнате', 'Загрузите фотографию комнаты, выберите стиль, масштаб обновления, категории и бюджет в тенге.'),
  component: Room,
});

const roomIcons = { 'Гостиная': Sofa, 'Спальня': BedDouble, 'Кухня': CookingPot, 'Ванная': Bath, 'Детская': Baby, 'Кабинет': BriefcaseBusiness, 'Прихожая': DoorOpen, 'Столовая': Utensils, 'Другое': Shapes };
const roomOptions = roomTypes.map(label => ({ label, icon: roomIcons[label] }));
const categories = [{ label: 'Диван', icon: Sofa }, { label: 'Кровать', icon: BedDouble }, { label: 'Столы', icon: Table }, { label: 'Стулья', icon: Armchair }, { label: 'Хранение', icon: Archive }, { label: 'Свет', icon: Lamp }, { label: 'Пол и стены', icon: Layers }, { label: 'Декор', icon: Flower2 }] as const;
const scopeOptions: { label: UpdateScope; description: string; icon: typeof Sofa }[] = [
  { label: 'Дополнить интерьер', description: 'Подбор мебели, освещения и декора', icon: Sofa },
  { label: 'Обновить отделку', description: 'Рекомендации по цвету стен, полу и материалам', icon: PaintRoller },
  { label: 'Комплексное обновление', description: 'Мебель, декор и отделочные материалы', icon: Layers3 },
];
const areaFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

function Room() {
  const { input, setInput, setAnalysis } = useInterior();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const navigate = useNavigate();
  const analyze = useServerFn(analyzeRoom);

  function update<K extends keyof RoomInput>(key: K, value: RoomInput[K]) {
    setInput(current => ({ ...current, [key]: value }));
    setError('');
  }
  function updateDimension(key: 'length' | 'width', value: number | null) {
    setInput(current => {
      const next = { ...current, [key]: value };
      return { ...next, area: calculateArea(next.length, next.width) };
    });
    setError('');
  }
  function chooseStyle(style: StyleOption) {
    setInput(current => ({ ...current, style, customStyle: '' }));
    setError('');
  }
  function updateCustomStyle(customStyle: string) {
    setInput(current => ({ ...current, customStyle, style: customStyle.trim() ? null : current.style }));
    setError('');
  }
  async function loadFile(file: File | undefined) {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) { setError('Пожалуйста, выберите фотографию JPG или PNG.'); return; }
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image not supported');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      update('photo', canvas.toDataURL('image/jpeg', 0.85));
      setAnalysis(null);
    } catch { setError('Не удалось открыть изображение. Выберите другой файл.'); }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!input.photo) { setError('Загрузите фото вашей комнаты.'); return; }
    if (!input.budget || input.budget <= 0) { setError('Укажите бюджет больше нуля.'); return; }
    if (!input.categories.length) { setError('Выберите хотя бы одну категорию.'); return; }
    if (!input.city.trim()) { setError('Укажите город для подбора.'); return; }
    if (!input.style && !input.customStyle.trim()) { setError('Выберите стиль или введите свой вариант.'); return; }
    setBusy(true);
    setError('');
    try {
      const result = await analyze({ data: { ...input, adjustment: '', previousIds: [] } });
      if (!result.ok) { setError(result.error); return; }
      setAnalysis(result.analysis);
      await navigate({ to: '/selection' });
    } catch { setError('Не удалось выполнить анализ. Попробуйте позже.'); }
    finally { setBusy(false); }
  }

  return <main className="container">
    <Progress step={1} />
    <PageIntro eyebrow="Ваш дом начинается с вас" title="Расскажите о комнате" subtitle="Немного деталей — чтобы подобрать то, что подойдёт именно вам." />
    <form className="room-form" onSubmit={submit}>
      <div className="room-photo-column">
        <div className={`upload-zone ${dragging ? 'dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); void loadFile(event.dataTransfer.files[0]); }}>
          <input className="sr-only" ref={fileRef} aria-label="Фото комнаты" type="file" accept="image/jpeg,image/png" onChange={event => void loadFile(event.target.files?.[0])} />
          {input.photo ? <><img src={input.photo} alt="Ваше фото комнаты" /><Button variant="secondary" className="photo-replace" type="button" onClick={() => fileRef.current?.click()}><ImagePlus /> Заменить фото</Button></> : <><div className="upload-icon"><ImagePlus size={28} strokeWidth={1.4} /></div><strong>Добавьте фото вашей комнаты</strong><p>Перетащите сюда или выберите файл</p><Button type="button" variant="outline" className="upload-button" onClick={() => fileRef.current?.click()}>Выбрать фото <ArrowRight /></Button><p>JPG или PNG</p></>}
        </div>
        <p className="privacy-note"><ShieldCheck size={14} /> Не загружайте личные документы.</p>
      </div>
      <div>
        <fieldset className="field-group">
          <legend className="field-label">Тип помещения</legend>
          <div className="room-type-grid">{roomOptions.map(({ label, icon: Icon }) => <Button key={label} type="button" variant="choice" className="room-type-card" data-selected={input.room === label} aria-pressed={input.room === label} onClick={() => update('room', label as RoomType)}><Icon /><span>{label}</span></Button>)}</div>
        </fieldset>
        <div className="field-row">
          <div className="field-group"><label className="field-label" htmlFor="budget">Ваш бюджет</label><div className="money-input"><input className="form-input" id="budget" type="number" min="1" step="1" value={input.budget || ''} placeholder="300 000" onChange={event => update('budget', Number(event.target.value))} /><span>₸</span></div></div>
          <div className="field-group"><label htmlFor="city" className="field-label">Город</label><input id="city" className="form-input" value={input.city} maxLength={100} onChange={event => update('city', event.target.value)} /></div>
        </div>
        <fieldset className="field-group dimensions-block">
          <legend className="field-label">Размеры комнаты <small>Необязательное поле</small></legend>
          <div className="dimensions-row">
            <div><label className="dimension-label" htmlFor="length">Длина, м</label><input className="form-input" id="length" type="number" inputMode="decimal" min="0.5" step="0.1" placeholder="3.5" value={input.length ?? ''} onChange={event => updateDimension('length', event.target.value === '' || Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber)} /></div>
            <div><label className="dimension-label" htmlFor="width">Ширина, м</label><input className="form-input" id="width" type="number" inputMode="decimal" min="0.5" step="0.1" placeholder="4.2" value={input.width ?? ''} onChange={event => updateDimension('width', event.target.value === '' || Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber)} /></div>
          </div>
          {input.area !== null && <p className="area-result" role="status">Площадь помещения: <strong>{areaFormatter.format(input.area)} м²</strong></p>}
          <p className="field-hint">Укажите размеры, если они вам известны. Это поможет точнее подобрать мебель.</p>
        </fieldset>
        <fieldset className="field-group">
          <legend className="field-label">Какой стиль вам нравится?</legend>
          <div className="option-row style-tags">{styleOptions.map(style => <Button variant="choice" type="button" className="style-tag" key={style} data-selected={input.style === style} aria-pressed={input.style === style} onClick={() => chooseStyle(style)}>{style === 'Подберите за меня' && <Sparkles />}{style}</Button>)}</div>
          <label className="dimension-label custom-style-label" htmlFor="custom-style">Свой вариант стиля</label>
          <input className="form-input" id="custom-style" placeholder="Например, средиземноморский" maxLength={100} value={input.customStyle} onChange={event => updateCustomStyle(event.target.value)} />
        </fieldset>
        <fieldset className="field-group">
          <legend className="field-label">Что хотите изменить?</legend>
          <div className="scope-grid">{scopeOptions.map(({ label, description, icon: Icon }) => <label className="scope-card" data-selected={input.updateScope === label} key={label}><Icon className="scope-icon" /><span className="scope-copy"><strong>{label}</strong><small>{description}</small></span><input className="scope-radio" type="radio" name="update-scope" value={label} checked={input.updateScope === label} onChange={() => update('updateScope', label)} /></label>)}</div>
        </fieldset>
        <fieldset className="field-group">
          <legend className="field-label">Что подбираем? <small>Можно выбрать несколько</small></legend>
          <div className="option-row">{categories.map(({ label, icon: Icon }) => <Button key={label} type="button" variant="choice" data-selected={input.categories.includes(label)} aria-pressed={input.categories.includes(label)} onClick={() => update('categories', input.categories.includes(label) ? input.categories.filter(item => item !== label) : [...input.categories, label])}><Icon />{label}</Button>)}</div>
        </fieldset>
        {error && <p className="warning form-error" role="alert">{error}</p>}
        <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>{busy ? <><Loader2 className="animate-spin" /> Анализируем комнату и подбираем товары…</> : <>Подобрать интерьер <ArrowRight /></>}</Button>
      </div>
    </form>
  </main>;
}
