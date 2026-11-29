import { localDay } from '../../core/localDay';
import { recordDistance, recordSteps } from '../../db/activity';
import { cacheDailyStepReads } from './stepSync';

const stepPermission = { accessType: 'read', recordType: 'Steps' } as const;
const distancePermission = { accessType: 'read', recordType: 'Distance' } as const;

async function client() {
  try {
    return await import('react-native-health-connect');
  } catch {
    throw new Error('Health Connect requires a rebuilt Android development app');
  }
}

export async function healthConnectStatus() {
  const health = await client();
  const status = await health.getSdkStatus();
  if (status !== health.SdkAvailabilityStatus.SDK_AVAILABLE) return { available: false, granted: false };
  if (!(await health.initialize())) return { available: false, granted: false };
  const permissions = await health.getGrantedPermissions();
  return {
    available: true,
    granted: permissions.some(permission => permission.accessType === 'read' && permission.recordType === 'Steps'),
    distanceGranted: permissions.some(permission => permission.accessType === 'read' && permission.recordType === 'Distance'),
  };
}

export async function requestStepAccess() {
  const health = await client();
  if (await health.getSdkStatus() !== health.SdkAvailabilityStatus.SDK_AVAILABLE || !(await health.initialize())) throw new Error('Health Connect is unavailable on this device');
  const permissions = await health.requestPermission([stepPermission, distancePermission]);
  return permissions.some(permission => permission.accessType === 'read' && permission.recordType === 'Steps');
}

export async function openHealthSettings() {
  const health = await client();
  health.openHealthConnectSettings();
}

export async function readDailySteps(day: Date) {
  const health = await client();
  const { start, end } = localDay(day);
  const result = await health.aggregateRecord({
    recordType: 'Steps',
    timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
  });
  const count = result.COUNT_TOTAL;
  // The native bridge converts a missing aggregate to zero. Origins distinguish it from a measured total.
  if (count === null || count === undefined || (count === 0 && result.dataOrigins.length === 0)) return null;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Health Connect returned an invalid step total');
  return count;
}

async function readDailyDistance(day: Date) {
  const health = await client();
  const { start, end } = localDay(day);
  const result = await health.aggregateRecord({
    recordType: 'Distance',
    timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
  });
  return result.dataOrigins.length === 0 ? null : result.DISTANCE.inMeters;
}

export async function syncRecentSteps(days = 7) {
  if (!Number.isInteger(days) || days < 1 || days > 30) throw new Error('Sync range must be 1–30 days');
  const status = await healthConnectStatus();
  if (!status.available) throw new Error('Health Connect is unavailable on this device');
  if (!status.granted) throw new Error('Step permission is not granted');
  const current = new Date();
  const dates: { date: string; day: Date }[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const day = new Date(current);
    day.setDate(current.getDate() - offset);
    dates.push({ date: localDay(day).date, day });
  }
  const steps = await cacheDailyStepReads(dates, readDailySteps, (date, count) => recordSteps(date, count, 'health_connect', new Date().toISOString()));
  const distance = status.distanceGranted ? await cacheDailyStepReads(dates, readDailyDistance, recordDistance) : null;
  return { ...steps, distance };
}
