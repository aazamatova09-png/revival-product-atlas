import { parseCatalogue, type Product } from './rules';
const SHEET = '1P2UvTtWAKw332xyz8CmcOcRK30IifuaEybFpdaBcsq0';
let cache: { at: number; products: Product[] } | null = null;
let pending: Promise<Product[]> | null = null;
export async function loadCatalogue(): Promise<Product[]> {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.products;
  if (pending) return pending;
  pending = fetchCatalogue();
  try { return await pending; }
  finally { pending = null; }
}

async function fetchCatalogue(): Promise<Product[]> {
  const lovable = process.env['LOVABLE_API_KEY'];
  const key = process.env['GOOGLE_SHEETS_API_KEY'];
  if (!lovable || !key) throw new Error('Google Sheets credentials missing');
  // Keep Cyrillic A1 notation out of the gateway path and read all rows, not a fixed slice.
  const query = new URLSearchParams({ ranges: "'товары'!A:K", valueRenderOption: 'UNFORMATTED_VALUE' });
  const res = await fetch(`https://connector-gateway.lovable.dev/google_sheets/v4/spreadsheets/${SHEET}/values:batchGet?${query}`, { headers: { Authorization: `Bearer ${lovable}`, 'X-Connection-Api-Key': key } });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Sheets request failed [${res.status}]: ${body}`);
    throw new Error(`Sheets request failed [${res.status}]: ${body}`);
  }
  const body = (await res.json()) as { valueRanges?: { values?: unknown[][] }[] };
  const rows = body.valueRanges?.[0]?.values;
  if (!Array.isArray(rows)) throw new Error('Sheets response is missing catalogue rows');
  const products = parseCatalogue(rows.map(row => row.map(cell => String(cell ?? ''))));
  if (!products.length) throw new Error('Sheets catalogue contains no valid products');
  cache = { at: Date.now(), products };
  return cache.products;
}
