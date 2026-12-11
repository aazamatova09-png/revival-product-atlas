import { useRef, useState } from 'react';
import { FolderOpen, ImagePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { readPhoto } from './photo';

export function PhotoPicker({ photo, projectPhoto, onChange, label = 'Фото комнаты' }: { photo: string; projectPhoto: string; onChange: (p: string) => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  async function load(file: File | undefined) {
    if (!file) return; setError('');
    try { onChange(await readPhoto(file)); }
    catch (e) { setError(e instanceof Error && e.message === 'type' ? 'Выберите фото JPG, PNG или WebP.' : 'Не удалось открыть изображение.'); }
  }
  return <div>
    <p className="field-label">{label}</p>
    <input ref={ref} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={e => { void load(e.target.files?.[0]); e.target.value = ''; }} />
    {photo ? <div className="relative"><img src={photo} alt="Выбранное фото комнаты" className="w-full rounded-xl" /><button type="button" aria-label="Убрать фото" className="photo-clear" onClick={() => onChange('')}><X size={16} /></button></div>
      : <div className="upload-zone compact" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void load(e.dataTransfer.files[0]); }}><ImagePlus size={26} strokeWidth={1.4} /><p className="text-sm">Перетащите фото сюда · JPG, PNG, WebP</p></div>}
    <div className="mt-3 flex flex-wrap gap-2">
      <Button type="button" variant="choice" onClick={() => ref.current?.click()}><ImagePlus />{photo ? 'Заменить фото' : 'Загрузить фото'}</Button>
      {projectPhoto && projectPhoto !== photo && <Button type="button" variant="choice" onClick={() => onChange(projectPhoto)}><FolderOpen />Фото из проекта</Button>}
    </div>
    {error && <p role="alert" className="warning mt-2">{error}</p>}
  </div>;
}

export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return <fieldset><legend className="field-label">{label}</legend><div className="flex flex-wrap gap-2">{options.map(o => <Button key={o} type="button" size="sm" variant="choice" data-selected={o === value} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</Button>)}</div></fieldset>;
}
