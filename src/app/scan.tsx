import { useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ActionButton, FormField } from '../ui/FormField';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';
import { getGeminiKey, saveGeminiKey } from '../features/scanner/credentials';
import { selectMealPhoto, takeMealPhoto, type PreparedPhoto } from '../features/scanner/photo';
import { recognizeMeal } from '../features/scanner/recognition';
import { addMealEntries } from '../db/diary';
import { diaryTarget } from '../features/nutrition/diaryTarget';
import { findFoodReference } from '../features/nutrition/references';
import { per100g } from '../features/nutrition/serving';

type FoodDraft = { name: string; grams: string; details: string; calories: string; oil: string };

function estimate(food: FoodDraft) {
  const reference = findFoodReference(food.name);
  const grams = Number(food.grams);
  const oil = Number(food.oil);
  const base = reference && Number.isFinite(grams) && grams > 0 ? per100g(reference.per100g, 100, grams) : null;
  const calories = food.calories.trim() ? Number(food.calories) : base?.calories;
  if (calories === undefined || !Number.isFinite(calories) || calories < 0 || !Number.isFinite(oil) || oil < 0) return null;
  return {
    calories: calories + 9 * oil,
    protein: base?.protein ?? null,
    carbs: base?.carbs ?? null,
    fat: base?.fat == null ? null : base.fat + oil,
    fiber: base?.fiber ?? null,
  };
}

export default function ScanScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const { date: requestedDate, meal: requestedMeal } = useLocalSearchParams<{ date?: string; meal?: string }>();
  const { date, meal } = diaryTarget(requestedDate, requestedMeal);
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [key, setKey] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [foods, setFoods] = useState<FoodDraft[]>([]);
  const [freeTierConfirmed, setFreeTierConfirmed] = useState(false);

  async function choose(action: () => Promise<PreparedPhoto | null>) {
    if (busy) return;
    setBusy(true);
    try {
      const selected = await action();
      if (selected) {
        setPhoto(selected);
        setFoods([]);
        setFreeTierConfirmed(false);
      }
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
      const detected = await recognizeMeal(photo.uri);
      setFoods(detected.map((food) => ({
        name: food.name,
        grams: food.estimatedGrams === null ? '' : String(food.estimatedGrams),
        details: food.details,
        calories: '',
        oil: '',
      })));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not analyze photo');
    } finally {
      setBusy(false);
    }
  }

  function editFood(index: number, field: keyof FoodDraft, value: string) {
    setFoods((current) => current.map((food, position) =>
      position === index ? { ...food, [field]: value } : food,
    ));
  }

  async function saveReviewedMeal() {
    if (busy || foods.length === 0) return;
    const reviewed = foods.map(food => ({ food, nutrients: estimate(food) }));
    if (reviewed.some(({ food, nutrients }) => !food.name.trim() || !nutrients
      || (food.grams.trim() && (!Number.isFinite(Number(food.grams)) || Number(food.grams) <= 0)))) {
      setMessage('Check the food names, quantities, and oil. Enter calories for foods without a reference estimate.');
      return;
    }
    setBusy(true);
    try {
      await addMealEntries(reviewed.flatMap(({ food, nutrients }) => nutrients ? [{
          local_date: date,
          meal,
          food_name: food.name.trim(),
          serving_label: food.grams.trim() ? `${food.grams.trim()} g estimate` : 'estimated portion',
          quantity: 1,
          ...nutrients,
          source: 'ai_reviewed',
          notes: [
            food.details.trim(),
            food.grams.trim() && findFoodReference(food.name)?.url,
            Number(food.oil) > 0 && `Extra oil: ${Number(food.oil)} g`,
          ].filter(Boolean).join(' · ') || null,
        }] : []));
      setFoods([]);
      setMessage(`Reviewed foods saved to ${meal} on ${date}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save reviewed foods');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Food photo</Text>
      <Text style={styles.body}>A photo is sent to Google only when you tap Send. Google may use free-tier uploads to improve its services and human reviewers may process them. <Text onPress={() => { void Linking.openURL('https://ai.google.dev/gemini-api/terms'); }}>Google’s Gemini terms</Text></Text>
      <ActionButton label="Take photo" onPress={() => { void choose(takeMealPhoto); }} disabled={busy} />
      <ActionButton label="Choose photo" onPress={() => { void choose(selectMealPhoto); }} disabled={busy} />
      {photo && <Image source={{ uri: photo.uri }} style={styles.preview} resizeMode="contain" accessibilityLabel="Selected meal photo" />}
      {photo && <ActionButton label={freeTierConfirmed ? 'Free-tier project confirmed' : 'Confirm billing is disabled'} onPress={() => setFreeTierConfirmed((current) => !current)} />}
      {photo && <ActionButton label="Send photo to Gemini" onPress={() => { void analyze(); }} disabled={busy} />}
      {foods.map((food, index) => {
        const reference = findFoodReference(food.name);
        const nutrients = estimate(food);
        return (
        <View key={index} style={styles.result}>
          <FormField label={`Food ${index + 1} name`} value={food.name} onChangeText={(value) => editFood(index, 'name', value)} />
          <FormField label={`Food ${index + 1} estimated grams`} value={food.grams} onChangeText={(value) => editFood(index, 'grams', value)} keyboardType="decimal-pad" />
          {reference && <Text style={styles.body} onPress={() => { void Linking.openURL(reference.url); }}>{reference.label} · {reference.per100g.calories} kcal per 100 g · {reference.source} estimate</Text>}
          <FormField label={reference ? 'Calories override (optional)' : 'Calories for reviewed portion'} value={food.calories} onChangeText={(value) => editFood(index, 'calories', value)} keyboardType="decimal-pad" />
          <FormField label="Extra oil (optional)" value={food.oil} onChangeText={(value) => editFood(index, 'oil', value)} keyboardType="decimal-pad" suffix="g" />
          {nutrients && <Text style={styles.body}>Reviewed estimate: {Math.round(nutrients.calories)} kcal</Text>}
          <FormField label={`Food ${index + 1} notes, oil or hidden ingredients`} value={food.details} onChangeText={(value) => editFood(index, 'details', value)} />
        </View>
      ); })}
      {foods.length > 0 && <ActionButton label="Save reviewed foods" onPress={() => { void saveReviewedMeal(); }} disabled={busy} />}
      <FormField label="Personal Gemini API key" value={key} onChangeText={setKey} secureTextEntry />
      <ActionButton label="Save key on device" onPress={() => { void storeKey(); }} />
      <ActionButton label="Check saved key" onPress={() => { void getGeminiKey().then((saved) => setMessage(saved ? 'A key is saved on this device' : 'No key saved')); }} />
      {message && <View><Text style={styles.body}>{message}</Text></View>}
    </ScrollView>
  );
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  body: { color: theme.colors.muted, fontSize: 16 },
  preview: { width: '100%', height: 280, borderRadius: theme.radius.md },
  result: { gap: theme.spacing.md, padding: theme.spacing.md, backgroundColor: theme.colors.surface, borderRadius: theme.radius.md },
});
