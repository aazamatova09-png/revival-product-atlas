import { afterEach, describe, expect, it, vi } from 'vitest';
import { categoryGroups, filterCatalogue, roomInputSchema, roomTypes } from '@/features/interior/rules';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });

async function setup(rows: unknown[][]) {
  vi.stubEnv('LOVABLE_API_KEY', 'test-lovable');
  vi.stubEnv('GOOGLE_SHEETS_API_KEY', 'test-sheets');
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ valueRanges: [{ values: rows }] })));
  vi.stubGlobal('fetch', fetchMock);
  const { loadCatalogue } = await import('@/features/interior/catalogue.server');
  return { loadCatalogue, fetchMock };
}

describe('Full Google Sheets catalogue', () => {
  it('reads all columns A:K without a 2000-row cap or Cyrillic gateway path', async () => {
    const rows = [['ID'], ...Array.from({ length: 2100 }, (_, i) => [String(i + 1), 'Товар', 'Диван', 1000, 'Магазин', 'https://example.com/item'])];
    const { loadCatalogue, fetchMock } = await setup(rows);
    const products = await loadCatalogue();
    expect(products).toHaveLength(2100);
    expect(products.at(-1)?.id).toBe('2100');
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error('Missing catalogue request');
    const url = new URL(String(call[0]));
    expect(url.pathname).toBe('/google_sheets/v4/spreadsheets/1P2UvTtWAKw332xyz8CmcOcRK30IifuaEybFpdaBcsq0/values:batchGet');
    expect(url.searchParams.get('ranges')).toBe("'товары'!A:K");
    expect(url.searchParams.get('valueRenderOption')).toBe('UNFORMATTED_VALUE');
    expect(products[0]?.price).toBe(1000);
  });

  it('loads every category before filtering and accepts all nine room types', async () => {
    const entries = Object.entries(categoryGroups);
    const { loadCatalogue, fetchMock } = await setup([['ID'], ...entries.map(([group, names], i) => [String(i), group, names[0], 1000, 'Магазин', `https://example.com/${i}`])]);
    const products = await loadCatalogue();
    expect(products).toHaveLength(8);
    for (const group of Object.keys(categoryGroups) as (keyof typeof categoryGroups)[]) {
      expect(filterCatalogue(products, [group], 300000)).toHaveLength(1);
    }
    for (const room of roomTypes) {
      expect(roomInputSchema.safeParse({ photo: 'data:image/jpeg;base64,YWJj', room, budget: 300000, style: 'Скандинавский', customStyle: '', categories: Object.keys(categoryGroups), length: null, width: null, area: null, updateScope: 'Дополнить интерьер', city: 'Алматы', adjustment: '' }).success).toBe(true);
      expect(await loadCatalogue()).toHaveLength(8);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shares simultaneous reads and caches the full catalogue', async () => {
    const { loadCatalogue, fetchMock } = await setup([['ID'], ['1', 'Диван', 'Диван', 1000, 'Магазин', 'https://example.com/1']]);
    const [first, second] = await Promise.all([loadCatalogue(), loadCatalogue()]);
    expect(first).toEqual(second);
    expect(await loadCatalogue()).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('preserves failure status and allows a later request after a failed read', async () => {
    const { loadCatalogue, fetchMock } = await setup([['ID'], ['1', 'Диван', 'Диван', 1000, 'Магазин', 'https://example.com/1']]);
    fetchMock.mockResolvedValueOnce(new Response('Forbidden', { status: 403 }));
    await expect(loadCatalogue()).rejects.toThrow('Sheets request failed [403]: Forbidden');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await loadCatalogue()).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it('never substitutes built-in products for an inaccessible or empty sheet', async () => {
    const { loadCatalogue, fetchMock } = await setup([['ID']]);
    fetchMock.mockResolvedValueOnce(new Response('Unavailable', { status: 503 }));
    await expect(loadCatalogue()).rejects.toThrow('Sheets request failed [503]: Unavailable');
    await expect(loadCatalogue()).rejects.toThrow('Sheets catalogue contains no valid products');
  });
});