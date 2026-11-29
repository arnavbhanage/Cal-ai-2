import Svg, { Path } from 'react-native-svg';
import type { WorkoutGroup } from '../features/workout/groups';

const paths: Record<WorkoutGroup, string> = {
  Chest: 'M8 3c0 3-3 3-5 5l2 8 3 2m8-15c0 3 3 3 5 5l-2 8-3 2M5 10c2 3 5 4 7 4s5-1 7-4M12 7v7',
  Tricep: 'M5 19l3-6 2-7c.7-2 2.6-3 4.2-2.4 1.3.5 1.5 2 1 3.5l-2.2 7 6 3.9M8 13l5 1m-6 7 2-4',
  Bicep: 'M5 18l2-8 2-4 4-1 1 2-3 2-1 4c2-2 5-2 7 0l1 2 2-1 1 3c-2 3-5 4-9 4-3 0-5-1-7-3Z',
  Back: 'M8 3c0 3-3 3-5 5l3 8 1 4m9-17c0 3 3 3 5 5l-3 8-1 4M12 5v15M7 9l3 4m7-4-3 4',
  Shoulder: 'M5 18V9a5 5 0 0 1 5-5h4c3 0 5 2 5 5v9M5 11c2 0 4 2 4 4v4m10-8c-2 0-4 2-4 4v4M10 7h4',
  Legs: 'M7 3h10l-1 8 2 8-3 1-3-8-3 8-3-1 2-8-1-8Zm1 8h8',
  Abs: 'M7 4c2-1 8-1 10 0l1 7-2 8-4 2-4-2-2-8 1-7Zm5-1v17M7 9h10M7 14h10',
  Arms: 'M3 18l2-7 2-3 3 1-1 3-1 2c2-1 3 0 4 1 1-1 2-2 4-1l-1-2-1-3 3-1 2 3 2 7c-3 3-6 2-9 0-3 2-6 3-9 0Z',
};

export function WorkoutGroupIcon({ group, color }: { group: WorkoutGroup; color: string }) {
  return <Svg width={20} height={20} viewBox="0 0 24 24" accessible={false}>
    <Path d={paths[group]} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>;
}
