import { File } from 'expo-file-system';
import { getGeminiKey } from './credentials';
import { parseRecognition, type RecognizedFood } from './parseRecognition';

let pending: Promise<RecognizedFood[]> | null = null;

export function recognizeMeal(uri: string) {
  if (pending) return pending;
  pending = requestRecognition(uri).finally(() => { pending = null; });
  return pending;
}

async function requestRecognition(uri: string): Promise<RecognizedFood[]> {
  const key = await getGeminiKey();
  if (!key) throw new Error('Save your personal Gemini key first');
  const photo = new File(uri);
  if (photo.size > 2_000_000) throw new Error('Photo is too large');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [
          { text: 'Identify visible foods in this meal photo, including common Indian foods. Estimate grams where possible. Mention uncertainty and possible oil or hidden ingredients. Do not calculate calories.' },
          { inline_data: { mime_type: 'image/jpeg', data: await photo.base64() } },
        ] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseJsonSchema: {
            type: 'object',
            properties: { foods: { type: 'array', items: { type: 'object', properties: {
              name: { type: 'string' }, estimatedGrams: { type: ['number', 'null'] }, details: { type: 'string' },
            }, required: ['name', 'estimatedGrams', 'details'] } } },
            required: ['foods'],
          },
        },
      }),
    });
    if (response.status === 429) throw new Error('Gemini free-tier quota is exhausted. Try again later or log manually.');
    if (!response.ok) throw new Error(`Gemini request failed (${response.status})`);
    const body = await response.json();
    const parts: unknown = body?.candidates?.[0]?.content?.parts;
    const content = Array.isArray(parts) ? parts.find(part => !part?.thought && typeof part?.text === 'string')?.text : undefined;
    if (typeof content !== 'string') throw new Error('Gemini returned no food results');
    return parseRecognition(JSON.parse(content));
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Gemini timed out. Try again or log manually.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
