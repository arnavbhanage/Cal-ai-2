import { Text } from 'react-native';
import { useTheme } from './ThemeProvider';

export function WeightChange({ value, missing = 'No comparison yet' }: { value: number | null; missing?: string }) {
  const { theme } = useTheme();
  if (value === null) return <Text>{missing}</Text>;

  const rounded = Number(value.toFixed(1));
  if (rounded === 0) return <Text>0.0 kg</Text>;

  const rising = rounded > 0;
  const direction = rising ? 'Up' : 'Down';
  const amount = Math.abs(rounded).toFixed(1);
  return <Text
    style={{ color: rising ? theme.colors.trend.up : theme.colors.trend.down, fontWeight: '700' }}
    accessibilityLabel={`${direction} ${amount} kilograms`}
  >{rising ? '↑ +' : '↓ −'}{amount} kg</Text>;
}
