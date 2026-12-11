import { describe, expect, it } from 'vitest';
import { describeCityOrdering, parseCatalogue, selectRoomCatalogue, type RoomType } from '@/features/interior/rules';

// Isolated fixtures for rules, never imported by the application or used as a catalogue fallback.
const categories = ['Обеденный стол', 'Кухонный стол', 'Стул', 'Посуда', 'Светильник', 'Декор', 'Кровать', 'Пуф', 'Стеллаж', 'Текстиль', 'Консоль', 'Зеркало', 'Тумба', 'Письменный стол', 'Рабочий стол', 'Офисное кресло', 'Настольная лампа', 'Шкаф для ванной', 'Пенал для ванной', 'Плитка', 'Диван', 'Кресло', 'Журнальный стол', 'Комод', 'Ковер'];
const catalogue = parseCatalogue([['ID'], ...categories.map((category, index) => [String(index), category, category, '1000', 'Mebel.kz', `https://mebel.kz/product/test-${index}`, '', '', category === 'Кровать' ? 'Спальное место 120×200 см' : ''])]);
function select(room: RoomType, budget = 300000) {
  return selectRoomCatalogue(catalogue, { room, budget, categories: ['Диван'], updateScope: 'Дополнить интерьер' });
}
describe('Room-aware sheet selection', () => {
  it.each(['Кухня', 'Столовая'] as const)('%s includes dining/kitchen tables, chairs, lighting, tableware and decor despite sofa preference', room => {
    const selected = select(room).map(product => product.category);
    expect(selected).toEqual(expect.arrayContaining(['Обеденный стол', 'Кухонный стол', 'Стул', 'Светильник', 'Посуда', 'Декор']));
    expect(selected).not.toContain('Диван');
    expect(selected).not.toContain('Рабочий стол');
  });
  it('Детская includes only 120 cm beds, poufs, shelving, lighting, textiles and decor', () => {
    const adult = { ...catalogue.find(product => product.category === 'Кровать'), id: 'adult', name: 'Кровать 160', category: 'Кровать', size: 'Спальное место 160×200 см', price: 1000, store: '', url: 'https://mebel.kz/adult', color: '', style: '', availability: '', checked: '' };
    const selected = selectRoomCatalogue([...catalogue, adult], { room: 'Детская', budget: 300000, categories: ['Диван'], updateScope: 'Дополнить интерьер' });
    expect(selected.map(product => product.category)).toEqual(expect.arrayContaining(['Кровать', 'Пуф', 'Стеллаж', 'Светильник', 'Текстиль', 'Декор']));
    expect(selected.filter(product => product.category === 'Кровать').map(product => product.size)).toEqual(['Спальное место 120×200 см']);
  });
  it('Прихожая includes consoles, mirrors, poufs, cabinets and lighting', () => {
    expect(select('Прихожая').map(product => product.category)).toEqual(expect.arrayContaining(['Консоль', 'Зеркало', 'Пуф', 'Тумба', 'Светильник']));
  });
  it('Кабинет includes desks, office chairs, shelving and desk lamps', () => {
    expect(select('Кабинет').map(product => product.category)).toEqual(['Стеллаж', 'Письменный стол', 'Рабочий стол', 'Офисное кресло', 'Настольная лампа']);
  });
  it('Ванная includes bathroom cabinets, tall cabinets, mirrors, tiles and decor', () => {
    expect(select('Ванная').map(product => product.category)).toEqual(expect.arrayContaining(['Шкаф для ванной', 'Пенал для ванной', 'Зеркало', 'Плитка', 'Декор']));
  });
  it.each(['Гостиная', 'Спальня'] as const)('%s includes sofas, beds, armchairs, coffee tables, cabinets, dressers, rugs, textiles and lighting', room => {
    expect(select(room).map(product => product.category)).toEqual(expect.arrayContaining(['Диван', 'Кровать', 'Кресло', 'Журнальный стол', 'Тумба', 'Комод', 'Ковер', 'Текстиль', 'Светильник']));
  });
  it('Другое keeps actual affordable sheet products', () => expect(select('Другое')).toHaveLength(catalogue.length));
  it('does not invent products when the sheet has no affordable room items', () => expect(select('Кухня', 999)).toEqual([]));
  it('finishing-only mode still has no product bundles', () => {
    expect(selectRoomCatalogue(catalogue, { room: 'Ванная', budget: 300000, categories: ['Пол и стены'], updateScope: 'Обновить отделку' })).toEqual([]);
  });
  it('names the selected city and only actual stores, qualifying Kazakhstan delivery', () => {
    const products = catalogue.slice(0, 3).map((product, index) => ({ ...product, store: ['Mebel.kz', 'Nuance Store', 'ARMADA.kz'][index] ?? '' }));
    expect(describeCityOrdering(products, 'Астана')).toBe('Город заказа: Астана. Позиции из Mebel.kz, Nuance Store, ARMADA.kz: возможность заказа и доставки по Казахстану в этот город, наличие и стоимость доставки уточните у магазина.');
    expect(describeCityOrdering(catalogue.slice(0, 1), 'Шымкент')).not.toContain('ARMADA.kz');
  });
});