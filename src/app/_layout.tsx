import { Stack } from 'expo-router';
import { AppErrorBoundary } from '../core/AppErrorBoundary';
import { theme } from '../ui/theme';

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <Stack screenOptions={{ headerStyle: { backgroundColor: theme.colors.background }, headerTintColor: theme.colors.text, contentStyle: { backgroundColor: theme.colors.background } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="activity" options={{ title: 'Activity' }} />
        <Stack.Screen name="progress" options={{ title: 'Progress' }} />
        <Stack.Screen name="workout-insights" options={{ title: 'Workout insights' }} />
        <Stack.Screen name="scan" options={{ title: 'Food photo' }} />
        <Stack.Screen name="barcode" options={{ title: 'Barcode' }} />
      </Stack>
    </AppErrorBoundary>
  );
}
