import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { localDay } from '../core/localDay';
import { addMealEntry, mealsForDate, type Meal, type MealEntry } from '../db/diary';
import { createFood, deleteSavedFood, listSavedFoods, setFoodFavorite, updateSavedFood, type FoodServing } from '../db/foods';
import { createRecipe, listRecipes, recipePerServing, type RecipeSummary } from '../db/recipes';
import { ActionButton, FormField } from '../ui/FormField';
import { ChoiceChip } from '../ui/ChoiceChip';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';

type Saved = FoodServing & { name: string; favorite: number };
const meals: Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
const editableNutrients = ['calories', 'protein', 'carbs', 'fat', 'fiber'] as const;
type Edit = { item: Saved; name: string; label: string; amounts: Record<typeof editableNutrients[number], string> };
export default function SavedFoods() {
  const { styles } = useThemedStyles(makeStyles);
  const router = useRouter();
  const { date: requestedDate } = useLocalSearchParams<{ date?: string }>();
  const today = localDay(new Date()).date;
  const date = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : today;
  const [meal, setMeal] = useState<Meal>('breakfast');
  const [saved, setSaved] = useState<Saved[]>([]);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [recipeName, setRecipeName] = useState('');
  const [servings, setServings] = useState('1');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<Edit | null>(null);
  const refresh = useCallback(async () => {
    try {
      const [foods, availableRecipes, currentEntries] = await Promise.all([listSavedFoods(), listRecipes(), mealsForDate(date)]);
      setSaved(foods); setRecipes(availableRecipes); setEntries(currentEntries);
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Could not load saved foods'); }
  }, [date]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  async function run(task: () => Promise<unknown>, success: string) {
    if (busy) return;
    setBusy(true); setMessage('');
    try { await task(); await refresh(); setMessage(success); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Could not save food'); }
    finally { setBusy(false); }
  }
  function saveEntry(item: MealEntry) {
    void run(async () => {
      await createFood(item.food_name, {
        label: item.serving_label, grams: null, calories: item.calories / item.quantity,
        protein: item.protein === null ? null : item.protein / item.quantity,
        carbs: item.carbs === null ? null : item.carbs / item.quantity,
        fat: item.fat === null ? null : item.fat / item.quantity,
        fiber: item.fiber === null ? null : item.fiber / item.quantity,
      });
    }, 'Food saved for reuse');
  }
  function logSaved(item: Saved) {
    void run(() => addMealEntry({ local_date: date, meal, food_name: item.name, serving_label: item.label, quantity: 1, calories: item.calories, protein: item.protein, carbs: item.carbs, fat: item.fat, fiber: item.fiber, source: 'saved', notes: null }), 'Food added to diary');
  }
  function logRecipe(item: RecipeSummary) {
    void run(async () => {
      const nutrients = await recipePerServing(item.id);
      await addMealEntry({ local_date: date, meal, food_name: item.name, serving_label: 'recipe serving', quantity: 1, ...nutrients, source: 'recipe', notes: null });
    }, 'Recipe added to diary');
  }
  function saveEdit() {
    if (!edit) return;
    if (!edit.amounts.calories.trim()) { setMessage('Enter calories per serving.'); return; }
    const amount = (key: keyof Edit['amounts']) => edit.amounts[key].trim() ? Number(edit.amounts[key]) : null;
    void run(async () => {
      await updateSavedFood(edit.item.food_id, edit.item.id, edit.name, {
        label: edit.label, grams: edit.item.grams, calories: Number(edit.amounts.calories),
        protein: amount('protein'), carbs: amount('carbs'), fat: amount('fat'), fiber: amount('fiber'),
      });
      setEdit(null);
    }, 'Saved food updated');
  }
  function manage(item: Saved) {
    Alert.alert(item.name, item.label, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Edit', onPress: () => {
        const amounts = { calories: '', protein: '', carbs: '', fat: '', fiber: '' };
        for (const key of editableNutrients) amounts[key] = item[key]?.toString() ?? '';
        setEdit({ item, name: item.name, label: item.label, amounts });
      } },
      { text: 'Delete', style: 'destructive', onPress: () => {
        Alert.alert('Delete saved food?', item.name, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => { void run(() => deleteSavedFood(item.food_id), 'Saved food deleted'); } },
        ]);
      } },
    ]);
  }
  function saveRecipe() {
    const count = Number(servings);
    const items = entries.filter(item => selected.includes(item.id));
    if (!recipeName.trim() || !Number.isFinite(count) || count <= 0 || !items.length) { setMessage('Name the recipe, choose foods, and enter positive servings'); return; }
    void run(async () => {
      await createRecipe(recipeName, count, items.map(item => ({
        food_name: item.food_name, quantity: item.quantity,
        calories: item.calories / item.quantity,
        protein: item.protein === null ? null : item.protein / item.quantity,
        carbs: item.carbs === null ? null : item.carbs / item.quantity,
        fat: item.fat === null ? null : item.fat / item.quantity,
        fiber: item.fiber === null ? null : item.fiber / item.quantity,
      })));
      setRecipeName(''); setSelected([]); setServings('1');
    }, 'Recipe saved');
  }
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Saved foods & recipes</Text>
    <Text style={styles.muted}>Log a familiar food to {date} with one tap.</Text>
    <View style={styles.choices}>{meals.map(option => <ChoiceChip key={option} label={option[0].toUpperCase() + option.slice(1)} selected={meal === option} onPress={() => setMeal(option)} />)}</View>
    <Text style={styles.heading}>Favorites and saved foods</Text>
    {saved.length === 0 && <Text style={styles.muted}>Save a food from your diary to reuse it here.</Text>}
    {saved.map(item => <View key={item.id} style={styles.row}><Pressable accessibilityRole="button" accessibilityLabel={`Manage ${item.name}`} onPress={() => manage(item)} style={styles.rowText}><Text style={styles.name}>{item.name}</Text><Text style={styles.muted}>{item.label} · {Math.round(item.calories)} kcal</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={item.favorite ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`} onPress={() => { void run(() => setFoodFavorite(item.food_id, !item.favorite), 'Favorite updated'); }}><Text style={styles.action}>{item.favorite ? '★' : '☆'}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Log ${item.name}`} onPress={() => logSaved(item)}><Text style={styles.action}>Add</Text></Pressable></View>)}
    {edit && <>
      <Text style={styles.heading}>Edit saved food</Text>
      <FormField label="Food name" value={edit.name} onChangeText={name => setEdit({ ...edit, name })} />
      <FormField label="Serving" value={edit.label} onChangeText={label => setEdit({ ...edit, label })} />
      {editableNutrients.map(key => <FormField key={key} label={`${key[0].toUpperCase()}${key.slice(1)} per serving`} value={edit.amounts[key]} onChangeText={value => setEdit({ ...edit, amounts: { ...edit.amounts, [key]: value } })} keyboardType="decimal-pad" />)}
      <ActionButton label="Save changes" onPress={saveEdit} busy={busy} />
      <ActionButton label="Cancel edit" variant="ghost" onPress={() => setEdit(null)} />
    </>}
    <Text style={styles.heading}>Recipes</Text>
    {recipes.length === 0 && <Text style={styles.muted}>Combine foods from this day into a reusable recipe.</Text>}
    {recipes.map(item => <View key={item.id} style={styles.row}><View style={styles.rowText}><Text style={styles.name}>{item.name}</Text><Text style={styles.muted}>{item.item_count} ingredients · {item.servings} servings</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`Log one serving of ${item.name}`} onPress={() => logRecipe(item)}><Text style={styles.action}>Add</Text></Pressable></View>)}
    <Text style={styles.heading}>Save a food from {date}</Text>
    {entries.length === 0 && <Text style={styles.muted}>Log food in the diary first.</Text>}
    {entries.map(item => <View key={item.id} style={styles.row}><View style={styles.rowText}><Text style={styles.name}>{item.food_name}</Text><Text style={styles.muted}>{Math.round(item.calories)} kcal</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`Save ${item.food_name}`} onPress={() => saveEntry(item)}><Text style={styles.action}>Save</Text></Pressable></View>)}
    <Text style={styles.heading}>Create recipe from this day</Text>
    <Text style={styles.muted}>Choose the foods included in the full recipe, then enter how many servings it makes.</Text>
    {entries.map(item => <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(item.id) }} onPress={() => setSelected(ids => ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id])} style={styles.row}><Text style={styles.name}>{selected.includes(item.id) ? '☑' : '☐'} {item.food_name}</Text></Pressable>)}
    <FormField label="Recipe name" value={recipeName} onChangeText={setRecipeName} />
    <FormField label="Servings made" value={servings} onChangeText={setServings} keyboardType="decimal-pad" />
    <ActionButton label="Save recipe" onPress={saveRecipe} busy={busy} />
    {!!message && <Text accessibilityRole="alert" style={styles.muted}>{message}</Text>}
    <ActionButton label="Back to food diary" variant="ghost" onPress={() => router.back()} />
  </ScrollView>;
}
const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: 100 },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label },
  name: { color: theme.colors.text, fontSize: theme.typography.size.body, fontWeight: '600' },
  action: { color: theme.colors.accent, fontSize: theme.typography.size.body, fontWeight: '700', padding: theme.spacing.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm },
  rowText: { flex: 1 },
});
