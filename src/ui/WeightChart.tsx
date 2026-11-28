import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { rollingWeight } from '../features/dashboard/summary';
import type { WeightPoint } from '../db/dashboard';
import type { AppTheme } from './theme';
import { useThemedStyles } from './ThemeProvider';

type Props = { points: WeightPoint[]; startingWeight: number; targetWeight: number | null };
const WIDTH = 320;
const HEIGHT = 150;
const PAD = 16;

export function WeightChart({ points, startingWeight, targetWeight }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const data = rollingWeight(points);
  if (!data.length) return <Text style={styles.muted}>Log a weight to see your trend.</Text>;
  const values = [...data.map(point => point.kilograms), startingWeight, ...(targetWeight === null ? [] : [targetWeight])];
  const low = Math.min(...values) - 1;
  const high = Math.max(...values) + 1;
  const firstTime = new Date(`${data[0].local_date}T12:00:00`).getTime();
  const lastTime = new Date(`${data.at(-1)!.local_date}T12:00:00`).getTime();
  const x = (date: string) => PAD + (new Date(`${date}T12:00:00`).getTime() - firstTime) / Math.max(1, lastTime - firstTime) * (WIDTH - 2 * PAD);
  const y = (weight: number) => HEIGHT - PAD - (weight - low) / (high - low) * (HEIGHT - 2 * PAD);
  const line = data.map(point => `${x(point.local_date)},${y(point.kilograms)}`).join(' ');
  const rolling = data.filter(point => point.rollingAverage !== null).map(point => `${x(point.local_date)},${y(point.rollingAverage!)}`).join(' ');
  const selected = data.find(point => point.local_date === selectedDate) ?? data.at(-1)!;
  return <View style={styles.container}>
    <Svg width="100%" height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} accessibilityLabel="Weight history chart">
      <Line x1={PAD} x2={WIDTH - PAD} y1={y(startingWeight)} y2={y(startingWeight)} stroke={theme.colors.muted} strokeDasharray="3 4" strokeWidth={1} />
      {targetWeight !== null && <Line x1={PAD} x2={WIDTH - PAD} y1={y(targetWeight)} y2={y(targetWeight)} stroke={theme.colors.accent} strokeDasharray="3 4" strokeWidth={1} />}
      {data.length > 1 && <Polyline points={line} fill="none" stroke={theme.colors.chart.weight} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
      {rolling && <Polyline points={rolling} fill="none" stroke={theme.colors.chart.steps} strokeWidth={2} strokeOpacity={0.9} strokeLinejoin="round" strokeLinecap="round" />}
      {data.map(point => <Circle key={point.local_date} cx={x(point.local_date)} cy={y(point.kilograms)} r={point.local_date === selected.local_date ? 5 : 3.5} fill={theme.colors.chart.weight} onPress={() => setSelectedDate(point.local_date)} />)}
    </Svg>
    <View style={styles.axis}><Text style={styles.muted}>{data[0].local_date.slice(5)}</Text><Text style={styles.muted}>{data.at(-1)!.local_date.slice(5)}</Text></View>
    <Text style={styles.value}>{selected.local_date} · {selected.kilograms.toFixed(1)} kg{selected.rollingAverage === null ? '' : ` · 7-day average ${selected.rollingAverage.toFixed(1)} kg`}</Text>
    <Text style={styles.muted}>Starting {startingWeight.toFixed(1)} kg{targetWeight === null ? '' : ` · Target ${targetWeight.toFixed(1)} kg`}</Text>
  </View>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  container: { gap: theme.spacing.sm },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.caption },
  value: { color: theme.colors.text, fontSize: theme.typography.size.label, fontWeight: '600' },
});
