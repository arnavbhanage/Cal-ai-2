import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import type { AppTheme } from './theme';
import { useThemedStyles } from './ThemeProvider';

type MetricCardProps = {
  label: string;
  value: string;
  detail?: ReactNode;
  goal?: number;
  current?: number;
  onPress?: () => void;
};

export function MetricCard({ label, value, detail, goal, current, onPress }: MetricCardProps) {
  const { styles } = useThemedStyles(makeStyles);
  const progress = goal !== undefined && goal > 0 && current !== undefined && Number.isFinite(current)
    ? Math.max(0, Math.min(current / goal, 1))
    : null;
  const content = <>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value}</Text>
    {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    {progress !== null ? (
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
    ) : null}
  </>;
  if (onPress) {
    return <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value}`} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>{content}</Pressable>;
  }
  return <View style={styles.card}>{content}</View>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  card: { minHeight: 112, padding: theme.spacing.lg, borderRadius: theme.radius.md, backgroundColor: theme.colors.surface, borderWidth: theme.border.hairline, borderColor: theme.colors.border, gap: theme.spacing.xs },
  pressed: { opacity: 0.8 },
  label: { color: theme.colors.muted, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label, fontWeight: '600' },
  value: { color: theme.colors.text, fontSize: theme.typography.size.title, lineHeight: theme.typography.lineHeight.title, fontWeight: '700' },
  detail: { color: theme.colors.muted, fontSize: theme.typography.size.caption, lineHeight: theme.typography.lineHeight.caption },
  track: { marginTop: theme.spacing.sm, height: 6, borderRadius: theme.radius.pill, backgroundColor: theme.colors.elevated, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.colors.accent, borderRadius: theme.radius.pill },
});
