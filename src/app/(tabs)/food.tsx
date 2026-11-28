import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { addMealEntry, deleteMealEntry, duplicateMealEntry, mealsForDate, updateMealEntry, type Meal, type MealEntry } from '../../db/diary';
import { getGoal } from '../../db/goals';
import { recentMeals } from '../../db/nutritionHistory';
import { localDay } from '../../core/localDay';
import { scaleServing } from '../../features/nutrition/serving';
import { ActionButton, FormField } from '../../ui/FormField';
import { ChoiceChip } from '../../ui/ChoiceChip';
import type { AppTheme } from '../../ui/theme';
import { useThemedStyles } from '../../ui/ThemeProvider';

const meals: Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

export default function FoodScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const router = useRouter();
  const { entry, date: requestedDate } = useLocalSearchParams<{ entry?: string; date?: string }>();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [day, setDay] = useState(new Date());
  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [recent, setRecent] = useState<MealEntry[]>([]);
  const [calorieGoal, setCalorieGoal] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [serving, setServing] = useState('serving');
  const [notes, setNotes] = useState('');
  const [meal, setMeal] = useState<Meal>('breakfast');
  const [openMeals, setOpenMeals] = useState<Meal[]>(meals);
  const date = localDay(day).date;
  const total = entries.reduce((sum, item) => sum + item.calories, 0);
  const macro = (key: 'protein' | 'carbs' | 'fat') => {
    const known = entries.filter(item => item[key] !== null);
    return { value: known.length ? known.reduce((sum, item) => sum + item[key]!, 0) : null, known: known.length };
  };
  const proteinTotal = macro('protein');
  const carbTotal = macro('carbs');
  const fatTotal = macro('fat');
  useEffect(() => {
    if (!requestedDate || !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) return;
    const parsed = new Date(`${requestedDate}T12:00:00`);
    if (!Number.isFinite(parsed.getTime()) || localDay(parsed).date !== requestedDate) return;
    const timer = setTimeout(() => setDay(parsed), 0);
    return () => clearTimeout(timer);
  }, [requestedDate]);

  const refresh = useCallback(async () => {
    try {
      const [meals, goal, previous] = await Promise.all([mealsForDate(date), getGoal('calories', date), recentMeals()]);
      setEntries(meals); setCalorieGoal(goal?.amount ?? null); setRecent(previous);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load meals');
    }
  }, [date]);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  useFocusEffect(useCallback(() => {
    if (entry !== 'manual') return;
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
    return () => clearTimeout(timer);
  }, [entry]));

  function resetForm() {
    setEditing(null);
    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setQuantity('1');
    setServing('serving');
    setNotes('');
  }

  function edit(entry: MealEntry) {
    setEditing(entry);
    setName(entry.food_name);
    setCalories(String(entry.calories / entry.quantity));
    setProtein(entry.protein === null ? '' : String(entry.protein / entry.quantity));
    setCarbs(entry.carbs === null ? '' : String(entry.carbs / entry.quantity));
    setFat(entry.fat === null ? '' : String(entry.fat / entry.quantity));
    setQuantity(String(entry.quantity));
    setServing(entry.serving_label);
    setNotes(entry.notes ?? '');
    setMeal(entry.meal);
    scrollRef.current?.scrollToEnd({ animated: true });
  }

  async function save() {
    if (busy) return;
    const parsedCalories = Number(calories);
    const parsedQuantity = Number(quantity);
    if (!name.trim() || !calories.trim() || !Number.isFinite(parsedCalories) || parsedCalories < 0 || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setError('Enter a food name, valid calories, and a positive quantity');
      return;
    }
    const optional = (value: string) => value.trim() ? Number(value) : null;
    const macros = [protein, carbs, fat].map(optional);
    if (macros.some((value) => value !== null && (!Number.isFinite(value) || value < 0))) {
      setError('Macros must be nonnegative numbers');
      return;
    }
    const nutrients = scaleServing({ calories: parsedCalories, protein: macros[0], carbs: macros[1], fat: macros[2], fiber: null }, parsedQuantity);
    const entry = { local_date: date, meal, food_name: name.trim(), serving_label: serving.trim() || 'serving', quantity: parsedQuantity, ...nutrients, source: 'manual', notes: notes.trim() || null };
    setBusy(true);
    try {
      if (editing) await updateMealEntry(editing.id, entry);
      else await addMealEntry(entry);
      resetForm();
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save meal');
    } finally { setBusy(false); }
  }

  function confirmDelete(entry: MealEntry) {
    Alert.alert('Delete food?', entry.food_name, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { void deleteMealEntry(entry.id).then(refresh).catch(() => setError('Could not delete food')); } },
    ]);
  }
  async function addRecent(item: MealEntry) {
    if (busy) return;
    setBusy(true);
    try { await duplicateMealEntry(item.id, date); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not add recent food'); }
    finally { setBusy(false); }
  }

  return (
    <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>NUTRITION DIARY</Text>
      <Text accessibilityRole="header" style={styles.title}>Food</Text>
      <Text style={styles.muted}>A clear view of what you logged today.</Text>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1))} style={styles.dateButton}><Text style={styles.action}>‹</Text></Pressable>
        <Text style={styles.date}>{day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next day" onPress={() => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1))} style={styles.dateButton}><Text style={styles.action}>›</Text></Pressable>
      </View>
      <View style={styles.heroCard}>
        <Text style={styles.muted}>CALORIES LOGGED</Text>
        <Text style={styles.hero}>{entries.length ? Math.round(total).toLocaleString() : 'No meals yet'}{entries.length ? <Text style={styles.unit}> kcal</Text> : null}</Text>
        <Text style={styles.muted}>{calorieGoal === null ? 'No calorie target set' : entries.length ? `${Math.round(Math.abs(calorieGoal - total)).toLocaleString()} kcal ${total <= calorieGoal ? 'remaining' : 'above target'} · target ${Math.round(calorieGoal).toLocaleString()}` : `Target ${Math.round(calorieGoal).toLocaleString()} kcal`}</Text>
        {calorieGoal !== null && entries.length > 0 && <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(total / Math.max(1, calorieGoal), 1) * 100}%` }]} /></View>}
      </View>
      <View style={styles.macroGrid}>
        {([['Protein', proteinTotal], ['Carbs', carbTotal], ['Fat', fatTotal]] as const).map(([label, data]) => <View key={label} style={styles.macro}><Text style={styles.macroLabel}>{label}</Text><Text style={styles.macroValue}>{data.value === null ? '—' : `${Math.round(data.value)} g`}</Text><Text style={styles.macroDetail}>{data.known}/{entries.length} known</Text></View>)}
      </View>
      <Text style={styles.muted}>{entries.length} food {entries.length === 1 ? 'entry' : 'entries'} logged. Unknown macros remain uncounted.</Text>
      <View style={styles.methodGrid}>
        <View style={styles.method}><ActionButton label="Food photo" onPress={() => router.push('/scan')} /></View>
        <View style={styles.method}><ActionButton label="Barcode" variant="secondary" onPress={() => router.push('/barcode')} /></View>
        <View style={styles.method}><ActionButton label="Manual entry" variant="secondary" onPress={() => scrollRef.current?.scrollToEnd({ animated: true })} /></View>
        <View style={styles.method}><ActionButton label="History" variant="secondary" onPress={() => router.push('/nutrition-history')} /></View>
        <View style={styles.method}><ActionButton label="Saved foods" variant="secondary" onPress={() => router.push({ pathname: '/saved-foods', params: { date } })} /></View>
      </View>
      {meals.map((group) => (
        <View key={group} style={styles.group}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${group}, ${openMeals.includes(group) ? 'collapse' : 'expand'}`} onPress={() => setOpenMeals(current => current.includes(group) ? current.filter(item => item !== group) : [...current, group])} style={styles.row}><Text style={styles.groupTitle}>{group[0].toUpperCase() + group.slice(1)}</Text><Text style={styles.muted}>{Math.round(entries.filter(item => item.meal === group).reduce((sum, item) => sum + item.calories, 0))} kcal {openMeals.includes(group) ? '⌃' : '⌄'}</Text></Pressable>
          {openMeals.includes(group) && entries.filter((entry) => entry.meal === group).map((entry) => (
            <View key={entry.id} style={styles.entry}>
              <Text style={styles.entryText}>{entry.food_name}</Text>
              <Text style={styles.muted}>{entry.quantity} {entry.serving_label} · {Math.round(entry.calories)} kcal{entry.protein === null ? '' : ` · ${Math.round(entry.protein)} g protein`}</Text>
              <View style={styles.row}>
                <Pressable accessibilityRole="button" onPress={() => edit(entry)}><Text style={styles.action}>Edit</Text></Pressable>
                <Pressable accessibilityRole="button" onPress={() => confirmDelete(entry)}><Text style={styles.action}>Delete</Text></Pressable>
              </View>
            </View>
          ))}
          {openMeals.includes(group) && !entries.some((entry) => entry.meal === group) && <Text style={styles.empty}>No foods logged</Text>}
        </View>
      ))}
      <Text style={styles.groupTitle}>Recently logged</Text>
      {recent.length === 0 ? <Text style={styles.muted}>Foods you log will appear here for quick reuse.</Text> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentRow}>{recent.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Add ${item.food_name} again`} onPress={() => { void addRecent(item); }} style={styles.recentCard}><Text style={styles.entryText} numberOfLines={2}>{item.food_name}</Text><Text style={styles.muted}>{Math.round(item.calories)} kcal · Add again</Text></Pressable>)}</ScrollView>}
      <Text style={styles.groupTitle}>{editing ? 'Edit food' : 'Add food'}</Text>
      <View style={styles.mealChoices}>{meals.map((option) => <ChoiceChip key={option} label={option[0].toUpperCase() + option.slice(1)} selected={meal === option} onPress={() => setMeal(option)} />)}</View>
      <FormField label="Food name" value={name} onChangeText={setName} />
      <FormField label="Calories per serving" value={calories} onChangeText={setCalories} keyboardType="decimal-pad" />
      <FormField label="Serving size" value={serving} onChangeText={setServing} placeholder="e.g. 1 bowl or 100 g" />
      <FormField label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
      <FormField label="Protein (optional)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" />
      <FormField label="Carbs (optional)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" />
      <FormField label="Fat (optional)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" />
      <FormField label="Notes (optional)" value={notes} onChangeText={setNotes} />
      {error && <Text style={styles.error}>{error}</Text>}
      <ActionButton label={editing ? 'Save changes' : 'Add food'} onPress={() => { void save(); }} busy={busy} />
      {editing && <ActionButton label="Cancel edit" onPress={resetForm} />}
    </ScrollView>
  );
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: 120, gap: theme.spacing.md },
  eyebrow: { color: theme.colors.accent, fontSize: theme.typography.size.caption, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  hero: { color: theme.colors.text, fontSize: theme.typography.size.hero, fontWeight: '700' },
  unit: { color: theme.colors.muted, fontSize: theme.typography.size.body },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label },
  date: { color: theme.colors.text, fontSize: theme.typography.size.body, fontWeight: '600', alignSelf: 'center' },
  dateButton: { width: theme.size.touch, height: theme.size.touch, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surface, borderRadius: theme.radius.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: theme.spacing.sm, alignItems: 'center' },
  action: { color: theme.colors.accent, fontSize: theme.typography.size.body, paddingVertical: theme.spacing.sm },
  heroCard: { backgroundColor: theme.colors.surface, padding: theme.spacing.lg, borderRadius: theme.radius.lg, gap: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.border },
  progressTrack: { height: 8, backgroundColor: theme.colors.elevated, borderRadius: theme.radius.pill, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: theme.colors.chart.calories, borderRadius: theme.radius.pill },
  macroGrid: { flexDirection: 'row', gap: theme.spacing.xs },
  macro: { flex: 1, minWidth: 0, backgroundColor: theme.colors.surface, borderRadius: theme.radius.sm, padding: theme.spacing.sm, gap: theme.spacing.xs },
  macroLabel: { color: theme.colors.muted, fontSize: theme.typography.size.caption },
  macroValue: { color: theme.colors.text, fontSize: theme.typography.size.value, fontWeight: '700' },
  macroDetail: { color: theme.colors.muted, fontSize: theme.typography.size.caption },
  methodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  method: { width: '48%', flexGrow: 1 },
  mealChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  recentRow: { gap: theme.spacing.sm },
  recentCard: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: theme.spacing.md, width: 150, gap: theme.spacing.xs },
  group: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: theme.spacing.md, gap: theme.spacing.sm },
  groupTitle: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  entry: { borderTopWidth: 1, borderColor: theme.colors.border, paddingTop: theme.spacing.sm },
  entryText: { color: theme.colors.text, fontSize: 16 },
  empty: { color: theme.colors.muted, fontSize: 15 },
  error: { color: theme.colors.danger, fontSize: 15 },
});
