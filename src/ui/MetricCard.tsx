import { StyleSheet, Text, View } from 'react-native';
import { theme } from './theme';

type MetricCardProps = {
  label: string;
  value: string;
  goal?: number;
  current?: number;
};

export function MetricCard({ label, value, goal, current }: MetricCardProps) {
  const progress = goal && goal > 0 && current !== undefined
    ? Math.max(0, Math.min(current / goal, 1))
    : 0;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {goal !== undefined && current !== undefined ? (
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: theme.spacing.lg, borderRadius: theme.radius.md, backgroundColor: theme.colors.surface, gap: theme.spacing.sm },
  label: { color: theme.colors.muted, fontSize: 15 },
  value: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  track: { height: 8, borderRadius: 4, backgroundColor: theme.colors.elevated, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.colors.accent, borderRadius: 4 },
});
