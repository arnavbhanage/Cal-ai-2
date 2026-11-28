export type PackagedProduct = {
  barcode: string;
  name: string;
  brand: string | null;
  servingGrams: number | null;
  caloriesPer100g: number | null;
  proteinPer100g: number | null;
  carbsPer100g: number | null;
  fatPer100g: number | null;
};

function nutrient(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

export function parseProduct(barcode: string, body: unknown): PackagedProduct | null {
  if (!body || typeof body !== 'object' || !('product' in body) || !body.product) return null;
  const product = body.product as Record<string, unknown>;
  const nutrients = product.nutriments && typeof product.nutriments === 'object'
    ? product.nutriments as Record<string, unknown> : {};
  const serving = typeof product.serving_quantity === 'number' ? product.serving_quantity : null;
  return {
    barcode,
    name: typeof product.product_name === 'string' && product.product_name.trim() ? product.product_name.trim() : 'Unknown product',
    brand: typeof product.brands === 'string' ? product.brands : null,
    servingGrams: serving && serving > 0 ? serving : null,
    caloriesPer100g: nutrient(nutrients['energy-kcal_100g']),
    proteinPer100g: nutrient(nutrients.proteins_100g),
    carbsPer100g: nutrient(nutrients.carbohydrates_100g),
    fatPer100g: nutrient(nutrients.fat_100g),
  };
}

export async function lookupProduct(barcode: string): Promise<PackagedProduct | null> {
  if (!/^\d{8,14}$/.test(barcode)) throw new Error('Invalid packaged-food barcode');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v3/product/${barcode}?fields=product_name,brands,serving_quantity,nutriments`, {
      headers: { 'User-Agent': 'FitnessTracker/0.1 (personal Android app)' },
      signal: controller.signal,
    });
    if (response.status === 404) return null;
    if (response.status === 429) throw new Error('Product lookup limit reached. Try again later.');
    if (!response.ok) throw new Error(`Product lookup failed (${response.status})`);
    return parseProduct(barcode, await response.json());
  } finally {
    clearTimeout(timeout);
  }
}
