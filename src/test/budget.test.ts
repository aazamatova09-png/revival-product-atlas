import { describe, expect, it } from 'vitest';
import { materialCost, num, roomGeometry, floorGeometry, type MaterialLine } from '@/features/interior/budget';

const line = (p: Partial<MaterialLine>): MaterialLine => ({ surface: 'walls', name: 'x', price: 1000, unit: 'м²', coverage: 0, canVolume: 0, reserve: 0, layers: 1, ...p });
describe('room geometry', () => {
  it('accepts decimal commas', () => { expect(num('3,25')).toBe(3.25); expect(num('-1')).toBeNull(); expect(num('')).toBeNull(); });
  it('rectangle: floor, perimeter, ceiling and net wall area minus openings', () => {
    const g = roomGeometry('rect', { a: 4, b: 3 }, 2.7, [{ width: 1.5, height: 1.4, count: 1 }, { width: 0.8, height: 2, count: 1 }]);
    expect(g).toMatchObject({ floor: 12, perimeter: 14, ceiling: 12, grossWalls: 37.8, openings: 3.7, walls: 34.1 });
  });
  it('L-shape subtracts the cutout but keeps the outer perimeter', () => {
    expect(floorGeometry('l', { a: 5, b: 4, c: 2, d: 1 })).toEqual({ floor: 18, perimeter: 18 });
  });
  it('polygon uses the shoelace formula', () => {
    expect(floorGeometry('poly', {}, [[0, 0], [4, 0], [4, 3], [0, 3]])).toEqual({ floor: 12, perimeter: 14 });
  });
  it('rejects impossible cutouts', () => { expect(floorGeometry('l', { a: 2, b: 2, c: 3, d: 1 })).toBeNull(); });
});
describe('material cost', () => {
  it('per m² adds reserve without rounding', () => { expect(materialCost(10, line({ reserve: 10 }))!.cost).toBe(11000); });
  it('paint: layers and reserve, whole cans rounded up', () => {
    // 34.1 m² × 1.1 × 2 layers ÷ 10 m²/л = 7.5 л → 3 cans of 2.7 л
    const r = materialCost(34.1, line({ unit: 'л', coverage: 10, canVolume: 2.7, reserve: 10, layers: 2, price: 3000 }))!;
    expect(r.quantity).toBe(3); expect(r.cost).toBe(Math.round(3 * 2.7 * 3000));
  });
  it('packs are rounded up', () => {
    expect(materialCost(12, line({ unit: 'уп.', coverage: 2.2, reserve: 5, price: 9000 }))!.quantity).toBe(6);
    expect(materialCost(11, line({ unit: 'уп.', coverage: 2.2, price: 1 }))!.quantity).toBe(5);
  });
});

import { costStatus } from '@/features/interior/rules';
describe('RoomMatch cost criterion', () => {
  it('fits within the remaining budget', () => { expect(costStatus(100, 300, 150).status).toBe('Подходит'); });
  it('partly fits when only the whole budget covers it', () => { expect(costStatus(200, 300, 150).status).toBe('Частично подходит'); });
  it('needs clarification above the budget or without one', () => { expect(costStatus(400, 300, 0).status).toBe('Требуется уточнение'); expect(costStatus(1, 0, 0).status).toBe('Требуется уточнение'); });
});
