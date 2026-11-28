import { StyleSheet, Text, View } from 'react-native';
import { ActionButton } from './FormField';
import { theme } from './theme';

type DataStateProps = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function DataState({ title, message, actionLabel, onAction }: DataStateProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? <ActionButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: theme.spacing.lg, gap: theme.spacing.md, alignItems: 'stretch' },
  title: { color: theme.colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  message: { color: theme.colors.muted, fontSize: 16, textAlign: 'center' },
});
