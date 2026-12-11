import { z } from 'zod';

// App category groups → exact category names used in the product sheet.
export const categoryGroups = {
  'Диван': ['Диван', 'Кресло', 'Пуф'],
  'Кровать': ['Кровать', 'Прикроватная тумба'],
  'Столы': ['Журнальный стол', 'Обеденный стол', 'Кухонный стол', 'Письменный стол', 'Рабочий стол', 'Стол', 'Консоль'],
  'Стулья': ['Стул', 'Барный стул', 'Офисное кресло'],
  'Хранение': ['Шкаф', 'Стеллаж', 'ТВ-тумба', 'Тумба', 'Комод', 'Комод/тумба', 'Навесной шкаф', 'Полка', 'Витрина', 'Шкаф для ванной', 'Пенал для ванной'],
  'Свет': ['Светильник', 'Настольная лампа'],
  'Пол и стены': ['Напольное покрытие', 'Плитка', 'Ковер', 'Обои'],
  'Декор': ['Декор', 'Ваза', 'Посуда', 'Текстиль', 'Подушка', 'Зеркало', 'Плед'],
} as const;
export type CategoryGroup = keyof typeof categoryGroups;
const groupNames = Object.keys(categoryGroups) as [CategoryGroup, ...CategoryGroup[]];

export const roomTypes = ['Гостиная', 'Спальня', 'Кухня', 'Ванная', 'Детская', 'Кабинет', 'Прихожая', 'Столовая', 'Другое'] as const;
export const styleOptions = ['Скандинавский', 'Минимализм', 'Лофт', 'Современный', 'Классический', 'Неоклассика', 'Japandi', 'Бохо', 'Хай-тек', 'Эко-стиль', 'Прованс', 'Подберите за меня'] as const;
export const updateScopes = ['Дополнить интерьер', 'Обновить отделку', 'Комплексное обновление'] as const;
export type RoomType = typeof roomTypes[number];
export type StyleOption = typeof styleOptions[number];
export type UpdateScope = typeof updateScopes[number];

export function getRenovationPolicy(scope: UpdateScope) {
  return {
    includeCatalogueBundles: scope !== 'Обновить отделку',
    includeFinishingAdvice: scope !== 'Дополнить интерьер',
    catalogueGroups: Object.keys(categoryGroups).filter(group => group !== 'Пол и стены') as CategoryGroup[],
  };
}

const measurement = z.number().finite().min(0.5).max(1000).nullable();

export function calculateArea(length: number | null, width: number | null) {
  if (length === null || width === null || length < 0.5 || width < 0.5) return null;
  return Math.round(length * width * 100) / 100;
}

export const roomInputSchema = z.object({
  photo: z.string().max(12_000_000).regex(/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/),
  room: z.enum(roomTypes),
  budget: z.number().finite().positive(),
  style: z.enum(styleOptions).nullable(),
  customStyle: z.string().trim().max(100),
  categories: z.array(z.enum(groupNames)).min(1),
  length: measurement,
  width: measurement,
  area: z.number().finite().positive().max(1_000_000).nullable(),
  updateScope: z.enum(updateScopes),
  city: z.string().min(1).max(100),
  adjustment: z.enum(['', 'Дешевле', 'Другой цвет', 'Другой стиль']),
  previousIds: z.array(z.string().max(20)).max(60).optional(),
}).superRefine((input, context) => {
  if (!input.style && !input.customStyle) context.addIssue({ code: 'custom', path: ['customStyle'], message: 'Выберите или введите стиль.' });
  if (input.area !== calculateArea(input.length, input.width)) context.addIssue({ code: 'custom', path: ['area'], message: 'Площадь должна соответствовать длине и ширине.' });
});
export type RoomInput = z.infer<typeof roomInputSchema>;

export type Product = { id: string; name: string; category: string; price: number; store: string; url: string; color: string; style: string; size: string; availability: string; checked: string };
export type Bundle = { title: string; explanation: string; products: Product[]; total: number; remaining: number };
export type Analysis = { style: string; colors: string; lighting: string; note: string; bundles: Bundle[] };

export const aiResultSchema = z.object({
  isRoom: z.boolean(), style: z.string(), colors: z.string(), lighting: z.string(), note: z.string(),
  bundles: z.array(z.object({ title: z.string(), explanation: z.string(), productIds: z.array(z.string()) })),
});

/** Parse sheet rows (header first). Rows without a valid price or http(s) link are skipped. */
export function parseCatalogue(rows: string[][]): Product[] {
  return rows.slice(1).flatMap(r => {
    const price = Number(String(r[3] ?? '').replace(/[^\d.]/g, ''));
    const url = String(r[5] ?? '').trim();
    if (!r[0] || !r[1] || !Number.isFinite(price) || price <= 0 || !/^https?:\/\//.test(url)) return [];
    return [{ id: String(r[0]).trim(), name: r[1].trim(), category: (r[2] ?? '').trim(), price, store: r[4] ?? '', url, color: r[6] ?? '', style: r[7] ?? '', size: r[8] ?? '', availability: r[9] ?? '', checked: r[10] ?? '' }];
  });
}

export function filterCatalogue(products: Product[], groups: CategoryGroup[], budget: number) {
  const allowed = new Set<string>(groups.flatMap(g => categoryGroups[g]));
  return products.filter(p => allowed.has(p.category) && p.price <= budget);
}

const lighting = ['Светильник', 'Настольная лампа'];
const decor = ['Декор', 'Ваза', 'Текстиль', 'Подушка', 'Плед'];
const living = ['Диван', 'Кровать', 'Кресло', 'Пуф', 'Журнальный стол', 'Прикроватная тумба', 'ТВ-тумба', 'Тумба', 'Комод', 'Комод/тумба', 'Ковер', ...decor, ...lighting];
export const roomCatalogueCategories: Record<RoomType, readonly string[]> = {
  'Кухня': ['Обеденный стол', 'Кухонный стол', 'Стол', 'Стул', 'Барный стул', 'Посуда', ...decor, ...lighting],
  'Столовая': ['Обеденный стол', 'Кухонный стол', 'Стол', 'Стул', 'Барный стул', 'Посуда', ...decor, ...lighting],
  'Детская': ['Кровать', 'Пуф', 'Стеллаж', ...decor, ...lighting],
  'Прихожая': ['Консоль', 'Зеркало', 'Пуф', 'Тумба', 'Комод/тумба', ...lighting],
  'Кабинет': ['Письменный стол', 'Рабочий стол', 'Офисное кресло', 'Стеллаж', 'Настольная лампа'],
  'Ванная': ['Шкаф для ванной', 'Пенал для ванной', 'Зеркало', 'Плитка', 'Декор', 'Ваза'],
  'Гостиная': living,
  'Спальня': living,
  'Другое': Object.values(categoryGroups).flat(),
};

/** Expand only to suitable, real sheet rows; selected groups are preferences, not a room-blocking gate. */
export function selectRoomCatalogue(products: Product[], input: Pick<RoomInput, 'room' | 'budget' | 'categories' | 'updateScope'>) {
  if (!getRenovationPolicy(input.updateScope).includeCatalogueBundles) return [];
  const normalize = (value: string) => value.trim().toLocaleLowerCase('ru-RU').replace(/ё/g, 'е');
  const allowed = new Set(roomCatalogueCategories[input.room].map(normalize));
  const preferred = new Set(input.categories.flatMap(group => categoryGroups[group]).map(normalize));
  return products.filter(product => {
    const category = normalize(product.category);
    if (product.price > input.budget || !allowed.has(category)) return false;
    if (input.room === 'Детская' && category === 'кровать') {
      return /(?:^|\D)120(?:\s*(?:[×xх*]|см)|\b)/i.test(`${product.size} ${product.name}`);
    }
    return true;
  }).sort((a, b) => Number(preferred.has(normalize(b.category))) - Number(preferred.has(normalize(a.category))));
}

export function describeCityOrdering(products: Product[], city: string) {
  const stores = [...new Set(products.map(product => product.store.trim()).filter(Boolean))];
  return `Город заказа: ${city.trim()}. ${stores.length ? `Позиции из ${stores.join(', ')}: ` : ''}возможность заказа и доставки по Казахстану в этот город, наличие и стоимость доставки уточните у магазина.`;
}

/** Resolve AI-chosen IDs against the catalogue; drop unknown/duplicate IDs and the most expensive items until the bundle fits the budget. */
export function buildBundle(ids: string[], catalogue: Product[], budget: number) {
  const byId = new Map(catalogue.map(p => [p.id, p]));
  const products = [...new Set(ids)].flatMap(id => byId.get(id) ?? []);
  while (products.reduce((s, p) => s + p.price, 0) > budget) {
    const max = products.reduce((a, b) => (b.price > a.price ? b : a));
    products.splice(products.indexOf(max), 1);
  }
  const total = products.reduce((s, p) => s + p.price, 0);
  return { products, total, remaining: budget - total };
}

export const formatMoney = (value: number) => new Intl.NumberFormat('ru-RU').format(value) + ' ₸';

/** Requested category groups that have no product in a bundle (finishes group excluded). */
export function missingGroups(products: Pick<Product, 'category'>[], requested: CategoryGroup[]): CategoryGroup[] {
  const present = new Set(products.map(p => p.category));
  return requested.filter(g => g !== 'Пол и стены' && !categoryGroups[g].some(c => present.has(c)));
}

// Indicative repair rates, ₸ per m² of floor area (not supplier quotes).
export const renovationWorks = {
  'Покраска стен': 4500,
  'Обои': 6000,
  'Ламинат': 9000,
  'Плитка': 15000,
  'Натяжной потолок': 5500,
  'Электрика': 7000,
} as const;
export type RenovationWork = keyof typeof renovationWorks;
export function estimateRenovation(area: number, works: RenovationWork[], furnitureTotal = 0) {
  const worksTotal = Math.round(works.reduce((sum, w) => sum + renovationWorks[w] * area, 0));
  return { worksTotal, furnitureTotal, total: worksTotal + furnitureTotal };
}

export type MatchStatus = 'Подходит' | 'Частично подходит' | 'Требуется уточнение';
/** Cost criterion is computed from sheet prices, never by the AI: within what is left of the budget fits, within the whole budget partly fits. */
export function costStatus(price: number, budget: number, spent: number): { status: MatchStatus; note: string } {
  if (!(budget > 0)) return { status: 'Требуется уточнение', note: 'Бюджет проекта не указан.' };
  const left = budget - spent;
  if (price <= left) return { status: 'Подходит', note: `${formatMoney(price)} — в пределах остатка бюджета (${formatMoney(left)}).` };
  if (price <= budget) return { status: 'Частично подходит', note: `${formatMoney(price)} — в пределах бюджета ${formatMoney(budget)}, но больше остатка (${formatMoney(Math.max(0, left))}).` };
  return { status: 'Требуется уточнение', note: `${formatMoney(price)} — дороже всего бюджета ${formatMoney(budget)}.` };
}
