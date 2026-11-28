import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { theme } from './theme';

type FormFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  error?: string;
  secureTextEntry?: boolean;
};

export function FormField({ label, value, onChangeText, placeholder, keyboardType, error, secureTextEntry }: FormFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.muted}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        style={[styles.input, error ? styles.invalid : undefined]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

type ActionButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function ActionButton({ label, onPress, disabled }: ActionButtonProps) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[styles.button, pressed && styles.buttonPressed, disabled && styles.buttonDisabled]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: theme.spacing.sm },
  label: { color: theme.colors.text, fontSize: 16, fontWeight: '600' },
  input: { minHeight: 52, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, color: theme.colors.text, paddingHorizontal: theme.spacing.md, fontSize: 17 },
  invalid: { borderColor: theme.colors.danger },
  error: { color: theme.colors.danger, fontSize: 14 },
  button: { minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radius.sm, backgroundColor: theme.colors.accent },
  buttonPressed: { opacity: 0.8 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: theme.colors.background, fontSize: 17, fontWeight: '700' },
});
