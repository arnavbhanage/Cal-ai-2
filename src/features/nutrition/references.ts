import { referenceData } from './referenceData.ts';

export function findFoodReference(name: string) {
  const normalize = (text: string) => text.toLowerCase().trim().replace(/[-\s]+/g, ' ');
  const key = normalize(name);
  const match = referenceData.find(([name, aliases]) => [name, ...aliases].some(label => normalize(label) === key));
  if (!match) return null;
  const [label, , source, url, calories, protein, carbs, fat, fiber] = match;
  return {
    label, source, url,
    per100g: { calories, protein, carbs, fat, fiber },
  };
}
