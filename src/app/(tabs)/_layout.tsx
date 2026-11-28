import { Tabs } from 'expo-router';
import { FloatingTabBar } from '../../ui/FloatingTabBar';
import { theme } from '../../ui/theme';

export default function TabLayout() {
  return <Tabs
    tabBar={props => <FloatingTabBar {...props} />}
    screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.colors.background } }}
  >
    <Tabs.Screen name="workout" options={{ title: 'Workout' }} />
    <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
    <Tabs.Screen name="food" options={{ title: 'Food' }} />
  </Tabs>;
}
