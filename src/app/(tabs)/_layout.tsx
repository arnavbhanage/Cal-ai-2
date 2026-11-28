import { Tabs } from 'expo-router';
import { FloatingTabBar } from '../../ui/FloatingTabBar';
import { useTheme } from '../../ui/ThemeProvider';

export default function TabLayout() {
  const { theme } = useTheme();
  return <Tabs
    tabBar={props => <FloatingTabBar {...props} />}
    screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.colors.background } }}
  >
    <Tabs.Screen name="workout" options={{ title: 'Workout' }} />
    <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
    <Tabs.Screen name="food" options={{ title: 'Food' }} />
  </Tabs>;
}
