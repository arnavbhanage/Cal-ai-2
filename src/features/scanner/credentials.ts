import * as SecureStore from 'expo-secure-store';

const keyName = 'geminiPersonalApiKey';

export async function saveGeminiKey(key: string) {
  if (!key.trim()) throw new Error('Enter a Gemini API key');
  await SecureStore.setItemAsync(keyName, key.trim());
}

export async function getGeminiKey() {
  return SecureStore.getItemAsync(keyName);
}

export async function clearGeminiKey() {
  await SecureStore.deleteItemAsync(keyName);
}
