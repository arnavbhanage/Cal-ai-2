export type RecognizedFood = { name: string; estimatedGrams: number | null; details: string };

export function parseRecognition(value: unknown): RecognizedFood[] {
  if (!value || typeof value !== 'object' || !('foods' in value) || !Array.isArray(value.foods)) {
    throw new Error('Gemini returned an invalid food list');
  }
  if (value.foods.length === 0) throw new Error('No foods were recognized. Log this meal manually or try another photo.');
  if (value.foods.length > 20) throw new Error('Gemini returned too many foods to review');
  return value.foods.map((food: unknown) => {
    if (!food || typeof food !== 'object' || !('name' in food) || typeof food.name !== 'string' || !food.name.trim()) {
      throw new Error('Gemini returned an invalid food');
    }
    const record = food as { name: string; estimatedGrams?: unknown; details?: unknown };
    const grams = record.estimatedGrams;
    if (grams !== null && grams !== undefined && (typeof grams !== 'number' || !Number.isFinite(grams) || grams <= 0 || grams > 10000)) {
      throw new Error('Gemini returned an invalid portion');
    }
    return {
      name: record.name.trim(),
      estimatedGrams: typeof grams === 'number' ? grams : null,
      details: typeof record.details === 'string' ? record.details : '',
    };
  });
}
