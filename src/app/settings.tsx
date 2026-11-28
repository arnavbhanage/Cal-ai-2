import { ScrollView, StyleSheet } from 'react-native';
import { useState } from 'react';
import { FormField } from '../ui/FormField';
import { theme } from '../ui/theme';

export default function SettingsScreen() {
  const [name, setName] = useState('');
  return <ScrollView contentContainerStyle={styles.content}><FormField label="Display name" value={name} onChangeText={setName} placeholder="Your name" /></ScrollView>;
}

const styles = StyleSheet.create({ content: { padding: theme.spacing.lg } });
