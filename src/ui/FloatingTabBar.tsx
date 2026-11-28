import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Dumbbell, LayoutDashboard, UtensilsCrossed } from 'lucide-react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { AppTheme } from './theme';
import { useTheme, useThemedStyles } from './ThemeProvider';

const labels: Record<string, string> = { workout: 'Workout', index: 'Dashboard', food: 'Food' };
const icons = { workout: Dumbbell, index: LayoutDashboard, food: UtensilsCrossed };

export function FloatingTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { mode } = useTheme();
  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(state.index));
  useEffect(() => {
    Animated.timing(position, { toValue: state.index, duration: theme.motion.normal, useNativeDriver: true }).start();
  }, [position, state.index, theme.motion.normal]);
  const slot = width / Math.max(state.routes.length, 1);
  return <View style={[styles.outer, { bottom: Math.max(insets.bottom, theme.spacing.sm) }]}>
    <BlurView intensity={45} tint={mode} blurMethod="dimezisBlurViewSdk31Plus" style={styles.glass}>
      <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={styles.inner}>
        {width > 0 && <Animated.View pointerEvents="none" style={[styles.indicator, { width: slot - theme.spacing.sm, transform: [{ translateX: Animated.multiply(position, slot) }] }]} />}
        {state.routes.map((route, index) => {
          const key = route.name as keyof typeof icons;
          const Icon = icons[key] ?? LayoutDashboard;
          const selected = state.index === index;
          const label = labels[route.name] ?? route.name;
          return <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => { if (!selected) { void Haptics.selectionAsync(); navigateToTab(route.key); } }}
            style={styles.tab}
          >
            <Icon size={route.name === 'index' ? 25 : 22} color={selected ? theme.colors.accent : theme.colors.muted} strokeWidth={selected ? 2.3 : 1.8} />
            <Text style={[styles.label, selected && styles.activeLabel]}>{label}</Text>
          </Pressable>;
        })}
      </View>
    </BlurView>
  </View>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  outer: { position: 'absolute', left: theme.spacing.lg, right: theme.spacing.lg, height: theme.size.floatingBar, borderRadius: theme.radius.pill, overflow: 'hidden', borderWidth: theme.border.hairline, borderColor: theme.colors.border, backgroundColor: theme.colors.glass, ...theme.shadow.floating },
  glass: { flex: 1 },
  inner: { flex: 1, flexDirection: 'row', padding: theme.spacing.xs },
  indicator: { position: 'absolute', top: theme.spacing.xs, bottom: theme.spacing.xs, left: theme.spacing.xs, borderRadius: theme.radius.pill, backgroundColor: theme.colors.elevated },
  tab: { flex: 1, minHeight: theme.size.touch, alignItems: 'center', justifyContent: 'center', gap: 2, zIndex: 1 },
  label: { color: theme.colors.muted, fontSize: theme.typography.size.caption, fontWeight: '600' },
  activeLabel: { color: theme.colors.text },
});
