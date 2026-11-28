import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View, type KeyboardTypeOptions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton, FormField } from './FormField';
import type { AppTheme } from './theme';
import { useThemedStyles } from './ThemeProvider';

type EntrySheetProps = {
  visible: boolean;
  title: string;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
  keyboardType?: KeyboardTypeOptions;
  suffix?: string;
  hint?: string;
  error?: string;
  busy?: boolean;
};

export function EntrySheet({ visible, title, label, value, onChangeText, onClose, onSave, keyboardType, suffix, hint, error, busy }: EntrySheetProps) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
    <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close entry" onPress={onClose} style={styles.scrim} />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, theme.spacing.lg) }]}>
        <View style={styles.handle} />
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <FormField label={label} value={value} onChangeText={onChangeText} keyboardType={keyboardType} suffix={suffix} hint={hint} error={error} />
        <View style={styles.actions}>
          <View style={styles.action}><ActionButton label="Cancel" variant="secondary" onPress={onClose} /></View>
          <View style={styles.action}><ActionButton label="Save" onPress={onSave} busy={busy} /></View>
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.56)' },
  sheet: { backgroundColor: theme.colors.surface, borderTopLeftRadius: theme.radius.lg, borderTopRightRadius: theme.radius.lg, borderColor: theme.colors.border, borderWidth: theme.border.hairline, padding: theme.spacing.lg, gap: theme.spacing.lg },
  handle: { width: 36, height: 4, borderRadius: theme.radius.pill, backgroundColor: theme.colors.border, alignSelf: 'center' },
  title: { color: theme.colors.text, fontSize: theme.typography.size.section, lineHeight: theme.typography.lineHeight.section, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
  action: { flex: 1 },
});
