import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, FormField } from '../ui/FormField';
import { theme } from '../ui/theme';
import { getGeminiKey, saveGeminiKey } from '../features/scanner/credentials';
import { selectMealPhoto, takeMealPhoto, type PreparedPhoto } from '../features/scanner/photo';
import { recognizeMeal } from '../features/scanner/recognition';
import type { RecognizedFood } from '../features/scanner/parseRecognition';

export default function ScanScreen() {
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [key, setKey] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [foods, setFoods] = useState<RecognizedFood[]>([]);
  const [freeTierConfirmed, setFreeTierConfirmed] = useState(false);

  async function choose(action: () => Promise<PreparedPhoto | null>) {
    if (busy) return;
    setBusy(true);
    try {
      setPhoto(await action());
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not prepare photo');
    } finally {
      setBusy(false);
    }
  }

  async function storeKey() {
    try {
      await saveGeminiKey(key);
      setKey('');
      setMessage('Key saved on this device');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save key');
    }
  }

  async function analyze() {
    if (!photo || busy) return;
    if (!freeTierConfirmed) {
      setMessage('Confirm that your Gemini project has billing disabled before sending the photo.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      setFoods(await recognizeMeal(photo.uri));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not analyze photo');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Food photo</Text>
      <Text style={styles.body}>A future scan will send your selected photo to Gemini only after you confirm it. Manual food logging remains available in Food.</Text>
      <ActionButton label="Take photo" onPress={() => { void choose(takeMealPhoto); }} disabled={busy} />
      <ActionButton label="Choose photo" onPress={() => { void choose(selectMealPhoto); }} disabled={busy} />
      {photo && <Image source={{ uri: photo.uri }} style={styles.preview} resizeMode="contain" accessibilityLabel="Selected meal photo" />}
      {photo && <ActionButton label={freeTierConfirmed ? 'Free-tier project confirmed' : 'Confirm billing is disabled'} onPress={() => setFreeTierConfirmed((current) => !current)} />}
      {photo && <ActionButton label="Send photo to Gemini" onPress={() => { void analyze(); }} disabled={busy} />}
      {foods.map((food, index) => (
        <Text key={index} style={styles.body}>{food.name} · {food.estimatedGrams ?? 'unknown'} g · {food.details}</Text>
      ))}
      <FormField label="Personal Gemini API key" value={key} onChangeText={setKey} secureTextEntry />
      <ActionButton label="Save key on device" onPress={() => { void storeKey(); }} />
      <ActionButton label="Check saved key" onPress={() => { void getGeminiKey().then((saved) => setMessage(saved ? 'A key is saved on this device' : 'No key saved')); }} />
      {message && <View><Text style={styles.body}>{message}</Text></View>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  body: { color: theme.colors.muted, fontSize: 16 },
  preview: { width: '100%', height: 280, borderRadius: theme.radius.md },
});
