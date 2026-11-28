import { useCallback, useRef, useState } from 'react';
import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { addMealEntry, deleteMealEntry, mealsForDate, updateMealEntry, type Meal, type MealEntry } from '../../db/diary';
import { localDay } from '../../core/localDay';
import { scaleServing } from '../../features/nutrition/serving';
import { ActionButton, FormField } from '../../ui/FormField';
import { theme } from '../../ui/theme';

const meals: Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

export default function FoodScreen() {
  const { entry } = useLocalSearchParams<{ entry?: string }>();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [day, setDay] = useState(new Date());
  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [meal, setMeal] = useState<Meal>('breakfast');
  const date = localDay(day).date;

  const refresh = useCallback(async () => {
    try {
      setEntries(await mealsForDate(date));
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
  }

  function edit(entry: MealEntry) {
    setEditing(entry);
    setName(entry.food_name);
    setCalories(String(entry.calories / entry.quantity));
    setProtein(entry.protein === null ? '' : String(entry.protein / entry.quantity));
    setCarbs(entry.carbs === null ? '' : String(entry.carbs / entry.quantity));
    setFat(entry.fat === null ? '' : String(entry.fat / entry.quantity));
    setQuantity(String(entry.quantity));
    setMeal(entry.meal);
  }

  async function save() {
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
    const entry = { local_date: date, meal, food_name: name.trim(), serving_label: 'serving', quantity: parsedQuantity, ...nutrients, source: 'manual', notes: null };
    try {
      if (editing) await updateMealEntry(editing.id, entry);
      else await addMealEntry(entry);
      resetForm();
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save meal');
    }
  }

  function confirmDelete(entry: MealEntry) {
    Alert.alert('Delete food?', entry.food_name, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { void deleteMealEntry(entry.id).then(refresh).catch(() => setError('Could not delete food')); } },
    ]);
  }

  return (
    <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Food diary</Text>
      <Link href="/scan" style={styles.action}>Food photo</Link>
      <Link href="/barcode" style={styles.action}>Scan barcode</Link>
      <View style={styles.row}>
        <Text accessibilityRole="button" onPress={() => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1))} style={styles.action}>Previous</Text>
        <Text style={styles.date}>{day.toLocaleDateString()}</Text>
        <Text accessibilityRole="button" onPress={() => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1))} style={styles.action}>Next</Text>
      </View>
      {meals.map((group) => (
        <View key={group} style={styles.group}>
          <Text style={styles.groupTitle}>{group[0].toUpperCase() + group.slice(1)}</Text>
          {entries.filter((entry) => entry.meal === group).map((entry) => (
            <View key={entry.id} style={styles.entry}>
              <Text style={styles.entryText}>{entry.food_name} · {entry.calories} kcal</Text>
              <View style={styles.row}>
                <Pressable accessibilityRole="button" onPress={() => edit(entry)}><Text style={styles.action}>Edit</Text></Pressable>
                <Pressable accessibilityRole="button" onPress={() => confirmDelete(entry)}><Text style={styles.action}>Delete</Text></Pressable>
              </View>
            </View>
          ))}
          {!entries.some((entry) => entry.meal === group) && <Text style={styles.empty}>No foods logged</Text>}
        </View>
      ))}
      <Text style={styles.groupTitle}>{editing ? 'Edit food' : 'Add food'}</Text>
      <View style={styles.row}>{meals.map((option) => <Pressable key={option} accessibilityRole="button" onPress={() => setMeal(option)}><Text style={[styles.action, meal === option && styles.selected]}>{option}</Text></Pressable>)}</View>
      <FormField label="Food name" value={name} onChangeText={setName} />
      <FormField label="Calories per serving" value={calories} onChangeText={setCalories} keyboardType="decimal-pad" />
      <FormField label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
      <FormField label="Protein (optional)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" />
      <FormField label="Carbs (optional)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" />
      <FormField label="Fat (optional)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" />
      {error && <Text style={styles.error}>{error}</Text>}
      <ActionButton label={editing ? 'Save changes' : 'Add food'} onPress={() => { void save(); }} />
      {editing && <ActionButton label="Cancel edit" onPress={resetForm} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: 120, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  date: { color: theme.colors.text, fontSize: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: theme.spacing.sm },
  action: { color: theme.colors.accent, fontSize: 16, paddingVertical: theme.spacing.sm },
  selected: { fontWeight: '700', textDecorationLine: 'underline' },
  group: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: theme.spacing.md, gap: theme.spacing.sm },
  groupTitle: { color: theme.colors.text, fontSize: 20, fontWeight: '700' },
  entry: { borderTopWidth: 1, borderColor: theme.colors.border, paddingTop: theme.spacing.sm },
  entryText: { color: theme.colors.text, fontSize: 16 },
  empty: { color: theme.colors.muted, fontSize: 15 },
  error: { color: theme.colors.danger, fontSize: 15 },
});
