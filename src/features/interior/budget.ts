// Pure renovation geometry and material maths for Silent Budget. All sizes in metres.
export const roomShapes = {
  square: { label: 'Квадратная', fields: [['a', 'Сторона']] },
  rect: { label: 'Прямоугольная', fields: [['a', 'Длина'], ['b', 'Ширина']] },
  l: { label: 'Г-образная', fields: [['a', 'Общая длина'], ['b', 'Общая ширина'], ['c', 'Длина выреза'], ['d', 'Ширина выреза']] },
  u: { label: 'П-образная', fields: [['a', 'Общая длина'], ['b', 'Общая ширина'], ['c', 'Ширина ниши'], ['d', 'Глубина ниши']] },
  cut: { label: 'Со срезанным углом', fields: [['a', 'Длина'], ['b', 'Ширина'], ['c', 'Срез по длине'], ['d', 'Срез по ширине']] },
  trap: { label: 'Трапециевидная', fields: [['a', 'Нижнее основание'], ['b', 'Верхнее основание'], ['h', 'Глубина (высота трапеции)']] },
  poly: { label: 'Многоугольная', fields: [] },
  manual: { label: 'Ручной ввод', fields: [['area', 'Площадь пола, м²'], ['perimeter', 'Периметр, м']] },
} as const;
export type RoomShape = keyof typeof roomShapes;
export type Dims = Partial<Record<'a' | 'b' | 'c' | 'd' | 'h' | 'area' | 'perimeter', number>>;
export type Opening = { width: number; height: number; count: number };

/** Parses "3,25" or "3.25"; returns null for empty, negative or invalid input. */
export function num(s: string): number | null {
  const v = Number(s.replace(',', '.').trim());
  return s.trim() && Number.isFinite(v) && v >= 0 ? v : null;
}
const round2 = (v: number) => Math.round(v * 100) / 100;

/** Shoelace area and perimeter of a closed polygon given as [x, y] vertices. */
export function polygon(points: [number, number][]) {
  if (points.length < 3) return null;
  let s = 0, p = 0;
  points.forEach(([x1, y1], i) => { const [x2, y2] = points[(i + 1) % points.length]!; s += x1 * y2 - x2 * y1; p += Math.hypot(x2 - x1, y2 - y1); });
  return { floor: Math.abs(s) / 2, perimeter: p };
}

export function floorGeometry(shape: RoomShape, d: Dims, points: [number, number][] = []): { floor: number; perimeter: number } | null {
  const { a = 0, b = 0, c = 0, d: dd = 0, h = 0 } = d;
  switch (shape) {
    case 'square': return a > 0 ? { floor: a * a, perimeter: 4 * a } : null;
    case 'rect': return a > 0 && b > 0 ? { floor: a * b, perimeter: 2 * (a + b) } : null;
    case 'l': return a > 0 && b > 0 && c > 0 && dd > 0 && c < a && dd < b ? { floor: a * b - c * dd, perimeter: 2 * (a + b) } : null;
    case 'u': return a > 0 && b > 0 && c > 0 && dd > 0 && c < a && dd < b ? { floor: a * b - c * dd, perimeter: 2 * (a + b) + 2 * dd } : null;
    case 'cut': return a > 0 && b > 0 && c > 0 && dd > 0 && c < a && dd < b ? { floor: a * b - (c * dd) / 2, perimeter: a + b + (a - c) + (b - dd) + Math.hypot(c, dd) } : null;
    case 'trap': {
      if (!(a > 0 && b > 0 && h > 0)) return null;
      const side = Math.hypot(Math.abs(a - b) / 2, h); // isosceles trapezoid
      return { floor: ((a + b) / 2) * h, perimeter: a + b + 2 * side };
    }
    case 'poly': return polygon(points);
    case 'manual': return d.area && d.area > 0 && d.perimeter && d.perimeter > 0 ? { floor: d.area, perimeter: d.perimeter } : null;
  }
}

export function roomGeometry(shape: RoomShape, d: Dims, height: number, openings: Opening[], points: [number, number][] = []) {
  const g = floorGeometry(shape, d, points);
  if (!g || !(height > 0)) return null;
  const openingArea = openings.reduce((s, o) => s + Math.max(0, o.width) * Math.max(0, o.height) * Math.max(0, Math.floor(o.count)), 0);
  const grossWalls = g.perimeter * height;
  return { floor: round2(g.floor), perimeter: round2(g.perimeter), ceiling: round2(g.floor), grossWalls: round2(grossWalls), openings: round2(openingArea), walls: round2(Math.max(0, grossWalls - openingArea)) };
}
export type Geometry = NonNullable<ReturnType<typeof roomGeometry>>;

export const surfaces = { floor: 'Пол', walls: 'Стены', ceiling: 'Потолок', plinth: 'Плинтус' } as const;
export type Surface = keyof typeof surfaces;
export const priceUnits = { 'м²': '₸/м²', 'л': '₸/л', 'уп.': '₸/уп.', 'м': '₸/пог. м' } as const;
export type PriceUnit = keyof typeof priceUnits;
export type MaterialLine = { surface: Surface; name: string; price: number; unit: PriceUnit; coverage: number; canVolume: number; reserve: number; layers: number; productId?: string };

/** Surface size a line covers: m² for floor/walls/ceiling, running metres for plinth. */
export const surfaceSize = (g: Geometry, s: Surface) => s === 'plinth' ? g.perimeter : g[s];

/**
 * Quantity and cost of one material.
 * м² / м: priced per unit of size, no rounding. л: litres = size × layers ÷ coverage (м²/л), bought in whole cans.
 * уп.: packs = size ÷ coverage (м²/уп. or м/уп.), rounded up. Reserve % is added before rounding; layers apply to paint (л) only.
 */
export function materialCost(size: number, l: MaterialLine) {
  const need = size * (1 + Math.max(0, l.reserve) / 100);
  if (l.unit === 'м²' || l.unit === 'м') return { quantity: round2(need), label: `${round2(need)} ${l.unit === 'м' ? 'пог. м' : 'м²'}`, cost: Math.round(need * l.price) };
  if (!(l.coverage > 0)) return null;
  if (l.unit === 'л') {
    const litres = (need * Math.max(1, Math.floor(l.layers))) / l.coverage;
    const can = l.canVolume > 0 ? l.canVolume : 1;
    const cans = Math.ceil(litres / can - 1e-9);
    return { quantity: cans, label: `${round2(litres)} л → ${cans} банк. по ${can} л`, cost: Math.round(cans * can * l.price) };
  }
  const packs = Math.ceil(need / l.coverage - 1e-9);
  return { quantity: packs, label: `${packs} уп.`, cost: Math.round(packs * l.price) };
}
