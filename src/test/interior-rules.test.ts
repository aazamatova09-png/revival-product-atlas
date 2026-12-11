import { describe, it, expect } from 'vitest';
import { roomInputSchema, parseCatalogue, filterCatalogue, buildBundle, calculateArea, roomTypes, getRenovationPolicy } from '@/features/interior/rules';
const input = { photo: 'data:image/jpeg;base64,YWJj', room: 'Гостиная', budget: 300000, style: 'Скандинавский', customStyle: '', categories: ['Диван', 'Свет'], length: null, width: null, area: null, updateScope: 'Дополнить интерьер', city: 'Алматы', adjustment: '' };
const rows = [['ID'], ['1', 'Диван А', 'Диван', '250000', 'S', 'https://s/1'], ['2', 'Лампа', 'Светильник', '40000', 'S', 'https://s/2'], ['3', 'Кровать', 'Кровать', '90000', 'S', 'https://s/3'], ['4', 'Без ссылки', 'Диван', '1000', 'S', ''], ['5', 'Диван Б', 'Диван', '400000', 'S', 'https://s/5']];
const cat = parseCatalogue(rows);
describe('Interior rules', () => {
  it('Дополнить интерьер permits catalogue furniture and decor but no finishing advice', () => {
    expect(getRenovationPolicy('Дополнить интерьер')).toMatchObject({ includeCatalogueBundles: true, includeFinishingAdvice: false });
    expect(getRenovationPolicy('Дополнить интерьер').catalogueGroups).not.toContain('Пол и стены');
  });
  it('Обновить отделку provides finishing advice without product bundles', () => {
    expect(getRenovationPolicy('Обновить отделку')).toMatchObject({ includeCatalogueBundles: false, includeFinishingAdvice: true });
  });
  it('Комплексное обновление combines finishing advice with budgeted catalogue furniture', () => {
    const policy = getRenovationPolicy('Комплексное обновление');
    expect(policy).toMatchObject({ includeCatalogueBundles: true, includeFinishingAdvice: true });
    expect(policy.catalogueGroups).not.toContain('Пол и стены');
    expect(buildBundle(['1', '2', '3'], filterCatalogue(cat, policy.catalogueGroups, 300000), 300000).total).toBeLessThanOrEqual(300000);
  });
  it('accepts JPG photos', () => expect(roomInputSchema.safeParse(input).success).toBe(true));
  it('rejects documents', () => expect(roomInputSchema.safeParse({ ...input, photo: 'data:application/pdf;base64,YWJj' }).success).toBe(false));
  it.each(roomTypes)('accepts room type %s and the default update scope', room => expect(roomInputSchema.safeParse({ ...input, room }).success).toBe(true));
  it('calculates decimal room area from length and width', () => expect(calculateArea(3.5, 4.2)).toBe(14.7));
  it('passes dimensions, area, custom style and update scope to the validated AI input', () => {
    const result = roomInputSchema.safeParse({ ...input, room: 'Кабинет', style: null, customStyle: 'Средиземноморский', length: 3.5, width: 4.2, area: 14.7, updateScope: 'Комплексное обновление' });
    expect(result.success).toBe(true);
  });
  it('rejects measurements below 0.5 metres', () => expect(roomInputSchema.safeParse({ ...input, length: 0.4 }).success).toBe(false));
  it('rejects negative measurements', () => expect(roomInputSchema.safeParse({ ...input, width: -2 }).success).toBe(false));
  it('rejects an area that does not match the dimensions', () => expect(roomInputSchema.safeParse({ ...input, length: 3.5, width: 4.2, area: 15 }).success).toBe(false));
  it('skips catalogue rows without a real link', () => expect(cat.map(p => p.id)).toEqual(['1', '2', '3', '5']));
  it('filters by selected categories and budget', () => expect(filterCatalogue(cat, ['Диван', 'Свет'], 300000).map(p => p.id)).toEqual(['1', '2']));
  it('counts exact total and remainder from sheet prices', () => expect(buildBundle(['1', '2'], cat, 300000)).toMatchObject({ total: 290000, remaining: 10000 }));
  it('ignores product IDs not in the catalogue', () => expect(buildBundle(['2', '99'], cat, 300000).products.map(p => p.id)).toEqual(['2']));
  it('never exceeds the budget', () => expect(buildBundle(['1', '2', '3'], cat, 300000).total).toBeLessThanOrEqual(300000));
});

import { missingGroups, estimateRenovation } from '@/features/interior/rules';
describe('studio rules', () => {
  it('lists requested groups absent from a bundle', () => {
    expect(missingGroups([{ category: 'Диван' }], ['Диван', 'Свет', 'Пол и стены'])).toEqual(['Свет']);
  });
  it('estimates works by area plus furniture', () => {
    expect(estimateRenovation(10, ['Покраска стен', 'Ламинат'], 100000)).toEqual({ worksTotal: 135000, furnitureTotal: 100000, total: 235000 });
  });
});
