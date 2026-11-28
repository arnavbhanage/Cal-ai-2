import { openDatabase } from './database';
import type { PackagedProduct } from '../features/barcode/product';

export async function cachedProduct(barcode: string): Promise<PackagedProduct | null> {
  const db = await openDatabase();
  const row = await db.getFirstAsync<{ payload: string }>('SELECT payload FROM barcode_products WHERE barcode=?', barcode);
  return row ? JSON.parse(row.payload) as PackagedProduct : null;
}

export async function cacheProduct(product: PackagedProduct) {
  const db = await openDatabase();
  await db.runAsync(
    'INSERT INTO barcode_products(barcode,payload) VALUES(?,?) ON CONFLICT(barcode) DO UPDATE SET payload=excluded.payload,fetched_at=CURRENT_TIMESTAMP,last_scanned_at=CURRENT_TIMESTAMP',
    product.barcode, JSON.stringify(product),
  );
}

export async function favoriteProduct(barcode: string, favorite: boolean) {
  const db = await openDatabase();
  await db.runAsync('UPDATE barcode_products SET favorite=? WHERE barcode=?', favorite ? 1 : 0, barcode);
}

export async function recentProducts() {
  const db = await openDatabase();
  const rows = await db.getAllAsync<{ payload: string; favorite: number }>(
    'SELECT payload,favorite FROM barcode_products ORDER BY favorite DESC,last_scanned_at DESC LIMIT 30',
  );
  return rows.map((row) => ({ product: JSON.parse(row.payload) as PackagedProduct, favorite: row.favorite === 1 }));
}
