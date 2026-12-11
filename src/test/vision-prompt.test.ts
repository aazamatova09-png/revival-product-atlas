import { describe, expect, it } from 'vitest';
import { buildVisionPrompt, effectiveKeep } from '@/features/interior/vision';

const all = { windows: true, doors: true, floor: true, walls: true, furniture: true };
describe('vision prompt', () => {
  it('always asks to preserve geometry, windows, doors and perspective', () => {
    const p = buildVisionPrompt({ style: 'Japandi', palette: '', mode: 'Сохранить мебель', wishes: '', keep: { ...all, windows: false, doors: false } });
    expect(p).toContain('геометрию'); expect(p).toContain('окон'); expect(p).toContain('дверных'); expect(p).toContain('перспективу');
  });
  it('replacing furniture never keeps furniture', () => {
    expect(effectiveKeep('Заменить мебель', all).furniture).toBe(false);
    expect(effectiveKeep('Полностью обновить интерьер', all).furniture).toBe(false);
  });
  it('keep-furniture and finishing modes always keep furniture', () => {
    expect(effectiveKeep('Сохранить мебель', { ...all, furniture: false }).furniture).toBe(true);
    expect(effectiveKeep('Изменить отделку', { ...all, furniture: false }).furniture).toBe(true);
  });
});
