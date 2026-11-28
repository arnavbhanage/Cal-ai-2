import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { createExercise, searchExercises, type Exercise } from '../../db/exercises';
import { ActionButton, FormField } from '../../ui/FormField';
import { theme } from '../../ui/theme';

export default function WorkoutScreen() {
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    try {
      setExercises(await searchExercises(query));
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load exercises');
    }
  }, [query]);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  async function addCustom() {
    try {
      await createExercise(name, muscle);
      setName('');
      setMuscle('');
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save exercise');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Exercises</Text>
      <FormField label="Search by exercise or muscle" value={query} onChangeText={setQuery} />
      {exercises.map((exercise) => (
        <View key={exercise.id} style={styles.row}>
          <Text style={styles.name}>{exercise.name}</Text>
          <Text style={styles.muscle}>{exercise.muscle_group ?? 'Other'}{exercise.custom ? ' · Custom' : ''}</Text>
        </View>
      ))}
      {exercises.length === 0 && !message && <Text style={styles.muscle}>No exercises found</Text>}
      <Text style={styles.heading}>Add custom exercise</Text>
      <FormField label="Exercise name" value={name} onChangeText={setName} />
      <FormField label="Muscle group" value={muscle} onChangeText={setMuscle} />
      <ActionButton label="Save exercise" onPress={() => { void addCustom(); }} />
      {message && <Text style={styles.error}>{message}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: 20, fontWeight: '700' },
  row: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm },
  name: { color: theme.colors.text, fontSize: 17, fontWeight: '600' },
  muscle: { color: theme.colors.muted, fontSize: 15 },
  error: { color: theme.colors.danger, fontSize: 15 },
});
