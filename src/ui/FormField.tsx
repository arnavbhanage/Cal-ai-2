import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import type { AppTheme } from './theme';
import { useThemedStyles } from './ThemeProvider';

type FormFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  error?: string;
  hint?: string;
  suffix?: string;
  multiline?: boolean;
  secureTextEntry?: boolean;
  editable?: boolean;
};

export function FormField({ label, value, onChangeText, placeholder, keyboardType, error, hint, suffix, multiline, secureTextEntry, editable = true }: FormFieldProps) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputShell, focused && styles.focused, error && styles.invalid, !editable && styles.disabled]}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error || hint}
          accessibilityState={{ disabled: !editable }}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.muted}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          editable={editable}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          selectionColor={theme.colors.accent}
          style={[styles.input, multiline && styles.multiline]}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

type ActionButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
};

export function ActionButton({ label, onPress, disabled, busy, variant = 'primary' }: ActionButtonProps) {
  const { theme, styles } = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        pressed && styles.pressed,
        (disabled || busy) && styles.buttonDisabled,
      ]}
    >
      {busy ? <ActivityIndicator color={variant === 'primary' ? theme.colors.accentText : theme.colors.text} /> : null}
      <Text style={[styles.buttonText, variant !== 'primary' && styles.alternateText]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  field: { gap: theme.spacing.sm },
  label: { color: theme.colors.text, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label, fontWeight: '600' },
  inputShell: { minHeight: theme.size.field, borderWidth: theme.border.hairline, borderColor: theme.colors.border, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface, flexDirection: 'row', alignItems: 'center' },
  focused: { borderColor: theme.colors.accent, borderWidth: theme.border.emphasized },
  invalid: { borderColor: theme.colors.danger },
  disabled: { opacity: 0.5 },
  input: { minHeight: theme.size.field, flex: 1, color: theme.colors.text, paddingHorizontal: theme.spacing.md, fontSize: theme.typography.size.body, lineHeight: theme.typography.lineHeight.body },
  multiline: { minHeight: 104, paddingVertical: theme.spacing.md },
  suffix: { color: theme.colors.muted, fontSize: theme.typography.size.body, paddingRight: theme.spacing.md },
  hint: { color: theme.colors.muted, fontSize: theme.typography.size.caption, lineHeight: theme.typography.lineHeight.caption },
  error: { color: theme.colors.danger, fontSize: theme.typography.size.caption, lineHeight: theme.typography.lineHeight.caption },
  button: { minHeight: theme.size.button, paddingHorizontal: theme.spacing.md, flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radius.sm, backgroundColor: theme.colors.accent },
  secondary: { backgroundColor: theme.colors.elevated, borderWidth: theme.border.hairline, borderColor: theme.colors.border },
  ghost: { backgroundColor: 'transparent' },
  pressed: { opacity: 0.78 },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: theme.colors.accentText, fontSize: theme.typography.size.body, fontWeight: '700' },
  alternateText: { color: theme.colors.text },
});
