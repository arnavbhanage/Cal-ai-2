import { StorageAccessFramework, deleteAsync, writeAsStringAsync } from 'expo-file-system/legacy';
import { localDay } from '../../core/localDay';
import { exportBackup } from '../../db/backup';

export async function saveBackup() {
  const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!permission.granted) return false;

  const contents = await exportBackup();
  const date = localDay(new Date()).date;
  const uri = await StorageAccessFramework.createFileAsync(
    permission.directoryUri,
    `FitnessTracker-backup-${date}`,
    'application/json',
  );

  try {
    await writeAsStringAsync(uri, contents);
  } catch (error) {
    await deleteAsync(uri, { idempotent: true }).catch(() => {});
    throw error;
  }
  return true;
}
