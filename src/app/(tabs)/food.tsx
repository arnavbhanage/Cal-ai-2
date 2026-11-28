import { ScrollView, StyleSheet, Text } from 'react-native';
import { useState } from 'react';
import { DataState } from '../../ui/DataState';
import { theme } from '../../ui/theme';

export default function FoodScreen() {
  const [day, setDay] = useState(new Date());
  const dayLabel = day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Food diary</Text>
      <Text style={styles.date}>{dayLabel}</Text>
      <Text onPress={() => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1))} accessibilityRole="button" style={styles.action}>Previous day</Text>
      <Text onPress={() => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1))} accessibilityRole="button" style={styles.action}>Next day</Text>
      <DataState title="No meals logged" message="Meals for this day will appear here." />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  date: { color: theme.colors.muted, fontSize: 18 },
  action: { color: theme.colors.accent, fontSize: 17, paddingVertical: theme.spacing.sm },
});
