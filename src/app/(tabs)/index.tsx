import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { MetricCard } from '../../ui/MetricCard';
import { theme } from '../../ui/theme';

export default function HomeScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Fitness Tracker</Text>
      <MetricCard label="Today" value="Ready when you are" />
      <Link href="/activity" style={styles.link}>Activity and steps</Link>
      <Link href="/progress" style={styles.link}>Progress</Link>
      <Link href="/settings" style={styles.link}>Settings</Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: 120, gap: theme.spacing.lg },
  title: { color: theme.colors.text, fontSize: 30, fontWeight: '700' },
  link: { color: theme.colors.accent, fontSize: 17, paddingVertical: theme.spacing.md },
});
