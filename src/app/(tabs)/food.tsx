import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addMealEntry, deleteMealEntry, duplicateMeal, duplicateMealEntry, mealsForDate, updateMealEntry, type Meal, type MealEntry } from '../../db/diary';
import { getGoal } from '../../db/goals';
import { recentMeals } from '../../db/nutritionHistory';
import { localDay } from '../../core/localDay';
import { scaleServing } from '../../features/nutrition/serving';
import { findFoodReference } from '../../features/nutrition/references';
import { EntrySheet } from '../../ui/EntrySheet';
import { ActionButton, FormField } from '../../ui/FormField';
import { ChoiceChip } from '../../ui/ChoiceChip';
import type { AppTheme } from '../../ui/theme';
import { useThemedStyles } from '../../ui/ThemeProvider';

const meals: Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

export default function FoodScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { entry, date: requestedDate, meal: requestedMeal } = useLocalSearchParams<{ entry?: string; date?: string; meal?: Meal }>();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const manualFormY = useRef<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const openManualForm = useCallback(() => {
    setManualOpen(true);
    if (manualFormY.current !== null) {
      scrollRef.current?.scrollTo({ y: Math.max(0, manualFormY.current - 8), animated: true });
    }
  }, []);
  const [day, setDay] = useState(new Date());
  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [recent, setRecent] = useState<MealEntry[]>([]);
  const [calorieGoal, setCalorieGoal] = useState<number | null>(null);
  const [macroGoals, setMacroGoals] = useState<(number | null)[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [serving, setServing] = useState('serving');
  const [notes, setNotes] = useState('');
  const [meal, setMeal] = useState<Meal>('breakfast');
  const [openMeals, setOpenMeals] = useState<Meal[]>(meals);
  const [copy, setCopy] = useState<{ group: Meal; date: string; destination: string } | null>(null);
  const [copyError, setCopyError] = useState('');
  const reference = findFoodReference(name);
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
      const [meals, goal, previous, ...macros] = await Promise.all([
        mealsForDate(date), getGoal('calories', date), recentMeals(),
        getGoal('protein', date), getGoal('carbs', date), getGoal('fat', date),
      ]);
      setEntries(meals); setCalorieGoal(goal?.amount ?? null); setRecent(previous);
      setMacroGoals(macros.map(target => target?.amount ?? null));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load meals');
    }
  }, [date]);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  useFocusEffect(useCallback(() => {
    if (entry !== 'manual' && entry !== 'menu') return;
    const timer = setTimeout(() => {
      if (entry === 'menu') {
        setMenuOpen(true);
      } else {
        if (requestedMeal && meals.includes(requestedMeal)) setMeal(requestedMeal);
        openManualForm();
      }
      router.setParams({ entry: '' });
    }, 0);
    return () => clearTimeout(timer);
  }, [entry, requestedMeal, openManualForm, router]));

  function resetForm() {
    setManualOpen(false);
    manualFormY.current = null;
    setEditing(null);
    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setFiber('');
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
    setFiber(entry.fiber === null ? '' : String(entry.fiber / entry.quantity));
    setQuantity(String(entry.quantity));
    setServing(entry.serving_label);
    setNotes(entry.notes ?? '');
    setMeal(entry.meal);
    openManualForm();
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
    const macros = [protein, carbs, fat, fiber].map(optional);
    if (macros.some((value) => value !== null && (!Number.isFinite(value) || value < 0))) {
      setError('Macros must be nonnegative numbers');
      return;
    }
    const nutrients = scaleServing({ calories: parsedCalories, protein: macros[0], carbs: macros[1], fat: macros[2], fiber: macros[3] }, parsedQuantity);
    const entry = { local_date: date, meal, food_name: name.trim(), serving_label: serving.trim() || 'serving', quantity: parsedQuantity, ...nutrients, source: editing?.source ?? 'manual', notes: notes.trim() || null };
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
    setMenuOpen(false);
    setBusy(true);
    try { await duplicateMealEntry(item.id, date); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not add recent food'); }
    finally { setBusy(false); }
  }

  async function copyMeal() {
    if (!copy || busy) return;
    const target = new Date(`${copy.destination}T12:00:00`);
    if (!Number.isFinite(target.getTime()) || localDay(target).date !== copy.destination || copy.date === copy.destination) {
      setCopyError('Enter a different date in YYYY-MM-DD format.');
      return;
    }
    setBusy(true);
    try {
      await duplicateMeal(copy.group, copy.date, copy.destination);
      setCopy(null);
      setDay(target);
    } catch (cause) {
      setCopyError(cause instanceof Error ? cause.message : 'Could not copy meal.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
        {([['Protein', proteinTotal], ['Carbs', carbTotal], ['Fat', fatTotal]] as const).map(([label, data], index) => <View key={label} style={styles.macro}><Text style={styles.macroLabel}>{label}</Text><Text style={styles.macroValue}>{data.value === null ? '—' : `${Math.round(data.value)} g`}</Text><Text style={styles.macroDetail}>{macroGoals[index] == null ? `${data.known}/${entries.length} known` : `Target ${macroGoals[index]} g`}</Text></View>)}
      </View>
      <Text style={styles.muted}>{entries.length} food {entries.length === 1 ? 'entry' : 'entries'} logged. Unknown macros remain uncounted.</Text>
      <ActionButton label="Add food" onPress={() => setMenuOpen(true)} />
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
          {openMeals.includes(group) && entries.some(item => item.meal === group) && <ActionButton label="Copy meal" variant="ghost" onPress={() => {
            const next = new Date(day);
            next.setDate(day.getDate() + 1);
            setCopyError('');
            setCopy({ group, date, destination: localDay(next).date });
          }} />}
        </View>
      ))}
      {manualOpen && <>
      <Text style={styles.groupTitle} onLayout={event => {
        const firstLayout = manualFormY.current === null;
        manualFormY.current = event.nativeEvent.layout.y;
        if (firstLayout) openManualForm();
      }}>{editing ? 'Edit food' : 'Manual entry'}</Text>
      <View style={styles.mealChoices}>{meals.map((option) => <ChoiceChip key={option} label={option[0].toUpperCase() + option.slice(1)} selected={meal === option} onPress={() => setMeal(option)} />)}</View>
      <FormField label="Food name" value={name} onChangeText={setName} />
      {reference && !editing && !calories.trim() && <ActionButton label={`Use ${reference.label} estimate`} variant="ghost" onPress={() => {
        setServing('100 g');
        setCalories(String(reference.per100g.calories));
        setProtein(reference.per100g.protein?.toString() ?? '');
        setCarbs(reference.per100g.carbs?.toString() ?? '');
        setFat(reference.per100g.fat?.toString() ?? '');
        setFiber(reference.per100g.fiber?.toString() ?? '');
        setNotes(`Estimated from ${reference.source} · ${reference.url}`);
      }} />}
      {reference && !editing && <Text style={styles.muted} onPress={() => { void Linking.openURL(reference.url); }}>{reference.source} · {reference.per100g.calories} kcal per 100 g</Text>}
      <FormField label="Calories per serving" value={calories} onChangeText={setCalories} keyboardType="decimal-pad" />
      <FormField label="Serving size" value={serving} onChangeText={setServing} placeholder="e.g. 1 bowl or 100 g" />
      <FormField label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
      <FormField label="Protein (optional)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" />
      <FormField label="Carbs (optional)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" />
      <FormField label="Fat (optional)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" />
      <FormField label="Fiber (optional)" value={fiber} onChangeText={setFiber} keyboardType="decimal-pad" />
      <FormField label="Notes (optional)" value={notes} onChangeText={setNotes} />
      <ActionButton label={editing ? 'Save changes' : 'Save food'} onPress={() => { void save(); }} busy={busy} />
      <ActionButton label="Cancel" variant="ghost" onPress={() => { resetForm(); setError(null); }} />
      </>}
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <Modal visible={menuOpen} transparent animationType="slide" onRequestClose={() => setMenuOpen(false)} statusBarTranslucent>
        <View style={styles.menuOverlay}>
          <Pressable style={styles.scrim} accessibilityRole="button" accessibilityLabel="Close food menu" onPress={() => setMenuOpen(false)} />
          <View style={styles.menuSheet} accessibilityViewIsModal>
            <ScrollView contentContainerStyle={[styles.menuContent, { paddingBottom: Math.max(bottom, 24) }]}>
              <Text accessibilityRole="header" style={styles.groupTitle}>Add food</Text>
              <ActionButton label="Manual entry" variant="secondary" onPress={() => { setMenuOpen(false); openManualForm(); }} />
              <ActionButton label="Food photo" variant="secondary" onPress={() => { setMenuOpen(false); router.push({ pathname: '/scan', params: { date, meal } }); }} />
              <ActionButton label="Barcode" variant="secondary" onPress={() => { setMenuOpen(false); router.push({ pathname: '/barcode', params: { date, meal } }); }} />
              <ActionButton label="Saved foods" variant="secondary" onPress={() => { setMenuOpen(false); router.push({ pathname: '/saved-foods', params: { date } }); }} />
              {recent.length > 0 && <>
                <Text style={styles.groupTitle}>Recently logged</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentRow}>
                  {recent.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Add ${item.food_name} again`} onPress={() => { void addRecent(item); }} style={styles.recentCard}><Text style={styles.entryText} numberOfLines={2}>{item.food_name}</Text><Text style={styles.muted}>{Math.round(item.calories)} kcal · Add again</Text></Pressable>)}
                </ScrollView>
              </>}
              <ActionButton label="Nutrition history" variant="ghost" onPress={() => { setMenuOpen(false); router.push('/nutrition-history'); }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
      <EntrySheet visible={copy !== null} title="Copy meal" label="Destination date" hint="YYYY-MM-DD" value={copy?.destination ?? ''} onChangeText={destination => setCopy(current => current && { ...current, destination })} onClose={() => setCopy(null)} onSave={() => { void copyMeal(); }} busy={busy} error={copyError || undefined} />
    </ScrollView>
  );
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingTop: theme.spacing.md, paddingBottom: 120, gap: theme.spacing.md },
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
  menuOverlay: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.56)' },
  menuSheet: { maxHeight: '80%', backgroundColor: theme.colors.surface, borderTopLeftRadius: theme.radius.lg, borderTopRightRadius: theme.radius.lg, borderColor: theme.colors.border, borderWidth: theme.border.hairline, overflow: 'hidden' },
  menuContent: { padding: theme.spacing.lg, gap: theme.spacing.sm },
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
