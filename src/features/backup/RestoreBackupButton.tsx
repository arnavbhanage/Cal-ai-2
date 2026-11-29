import { File } from 'expo-file-system';
import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { parseBackup, restoreBackup } from '../../db/backup';
import { ActionButton } from '../../ui/FormField';
import { useTheme } from '../../ui/ThemeProvider';
import { useProfile } from '../profile/ProfileContext';

type Props = { disabled?: boolean; onRestored?: () => void };

export function RestoreBackupButton({ disabled, onRestored }: Props) {
  const { refresh } = useProfile();
  const { theme, reloadMode } = useTheme();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function chooseBackup() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'application/octet-stream', 'text/plain'] });
      if (picked.canceled) return;
      const backup = parseBackup(await picked.result.text());
      const approved = await new Promise<boolean>(resolve => {
        Alert.alert('Restore this backup?', 'This replaces the fitness records and settings on this device with the contents of the selected file.', [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Restore', style: 'destructive', onPress: () => resolve(true) },
        ], { cancelable: true, onDismiss: () => resolve(false) });
      });
      if (!approved) return;
      await restoreBackup(backup);
      await Promise.all([refresh(), reloadMode()]);
      setMessage('Backup restored.');
      if (backup.get('user_profile')?.length) onRestored?.();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Could not restore the backup.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <ActionButton label="Restore JSON backup" variant="secondary" onPress={() => { void chooseBackup(); }} busy={busy} disabled={disabled} />
    {!!message && <Text accessibilityRole="alert" style={{ color: theme.colors.text }}>{message}</Text>}
  </>;
}
