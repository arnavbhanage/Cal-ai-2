import { StorageAccessFramework, deleteAsync, writeAsStringAsync } from 'expo-file-system/legacy';
import { localDay } from '../../core/localDay';
import { exportBackup } from '../../db/backup';
import { exportCsvFiles } from '../../db/csvExport';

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

export async function saveCsvExports() {
  const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!permission.granted) return 0;

  const files = await exportCsvFiles();
  const date = localDay(new Date()).date;
  const created: string[] = [];
  try {
    for (const { name, contents } of files) {
      const uri = await StorageAccessFramework.createFileAsync(permission.directoryUri, `FitnessTracker-${name}-${date}`, 'text/csv');
      created.push(uri);
      await writeAsStringAsync(uri, contents);
    }
  } catch (error) {
    await Promise.allSettled(created.map(uri => deleteAsync(uri, { idempotent: true })));
    throw error;
  }
  return created.length;
}
