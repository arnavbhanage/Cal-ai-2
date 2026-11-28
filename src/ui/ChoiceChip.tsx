import { Pressable, StyleSheet, Text } from 'react-native';
import type { AppTheme } from './theme';
import { useThemedStyles } from './ThemeProvider';

type ChoiceChipProps = { label: string; selected: boolean; onPress: () => void; hint?: string };

export function ChoiceChip({ label, selected, onPress, hint }: ChoiceChipProps) {
  const { styles } = useThemedStyles(makeStyles);
  return <Pressable
    accessibilityRole="radio"
    accessibilityLabel={label}
    accessibilityHint={hint}
    accessibilityState={{ selected }}
    onPress={onPress}
    style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
  >
    <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    {hint ? <Text style={[styles.hint, selected && styles.selectedLabel]}>{hint}</Text> : null}
  </Pressable>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  chip: { minHeight: theme.size.touch, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, borderRadius: theme.radius.md, backgroundColor: theme.colors.surface, borderWidth: theme.border.hairline, borderColor: theme.colors.border, justifyContent: 'center', gap: theme.spacing.xs },
  selected: { backgroundColor: theme.colors.elevated, borderColor: theme.colors.accent },
  pressed: { opacity: 0.78 },
  label: { color: theme.colors.text, fontSize: theme.typography.size.body, fontWeight: '600' },
  selectedLabel: { color: theme.colors.accent },
  hint: { color: theme.colors.muted, fontSize: theme.typography.size.caption, lineHeight: theme.typography.lineHeight.caption },
});
