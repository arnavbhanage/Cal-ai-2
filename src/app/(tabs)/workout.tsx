import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { createExercise, searchExercises, type Exercise } from '../../db/exercises';
import { createWorkoutTemplate, listWorkoutTemplates, renameWorkoutTemplate, type WorkoutTemplate } from '../../db/workouts';
import { ActionButton, FormField } from '../../ui/FormField';
import { theme } from '../../ui/theme';

export default function WorkoutScreen() {
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [message, setMessage] = useState('');
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [templateName, setTemplateName] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      setExercises(await searchExercises(query));
      setTemplates(await listWorkoutTemplates());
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

  async function saveTemplate() {
    try {
      if (editingTemplateId !== null) {
        await renameWorkoutTemplate(editingTemplateId, templateName);
      } else {
        await createWorkoutTemplate(templateName, selectedIds);
      }
      setTemplateName('');
      setSelectedIds([]);
      setEditingTemplateId(null);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save routine');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Exercises</Text>
      <Text style={styles.heading}>Routines</Text>
      {templates.map((template) => (
        <Pressable key={template.id} accessibilityRole="button" onPress={() => { setEditingTemplateId(template.id); setTemplateName(template.name); }}>
          <Text style={styles.name}>{template.name} · {template.exercise_count} exercises</Text>
        </Pressable>
      ))}
      <FormField label={editingTemplateId === null ? 'Routine name' : 'Rename routine'} value={templateName} onChangeText={setTemplateName} placeholder="Push, Pull, Legs, Upper, Lower, or Full Body" />
      <Text style={styles.muscle}>Select exercises below for a new routine.</Text>
      <ActionButton label={editingTemplateId === null ? 'Create routine' : 'Save routine name'} onPress={() => { void saveTemplate(); }} />
      <FormField label="Search by exercise or muscle" value={query} onChangeText={setQuery} />
      {exercises.map((exercise) => (
        <Pressable key={exercise.id} accessibilityRole="checkbox" accessibilityState={{ checked: selectedIds.includes(exercise.id) }} onPress={() => setSelectedIds((current) => current.includes(exercise.id) ? current.filter((id) => id !== exercise.id) : [...current, exercise.id])} style={styles.row}>
          <Text style={styles.name}>{exercise.name}</Text>
          <Text style={styles.muscle}>{exercise.muscle_group ?? 'Other'}{exercise.custom ? ' · Custom' : ''}</Text>
          <Text style={styles.muscle}>{selectedIds.includes(exercise.id) ? 'Selected' : 'Tap to select'}</Text>
        </Pressable>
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
