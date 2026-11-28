import { Stack } from 'expo-router';
import { View, ActivityIndicator, Text } from 'react-native';
import { AppErrorBoundary } from '../core/AppErrorBoundary';
import { ProfileProvider, useProfile } from '../features/profile/ProfileContext';
import { ThemeProvider, useTheme } from '../ui/ThemeProvider';

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <ThemeProvider><ProfileProvider><ProfileRoutes /></ProfileProvider></ThemeProvider>
    </AppErrorBoundary>
  );
}

function ProfileRoutes() {
  const { theme } = useTheme();
  const { status, error, refresh } = useProfile();
  return <>
    <Stack screenOptions={{ headerStyle: { backgroundColor: theme.colors.background }, headerTintColor: theme.colors.text, contentStyle: { backgroundColor: theme.colors.background } }}>
      <Stack.Protected guard={status !== 'ready'} redirectTo="/onboarding">
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={status === 'ready'} redirectTo="/onboarding">
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="activity" options={{ title: 'Activity' }} />
        <Stack.Screen name="progress" options={{ title: 'Progress' }} />
        <Stack.Screen name="weekly-report" options={{ title: 'Weekly report' }} />
        <Stack.Screen name="nutrition-history" options={{ title: 'Calorie history' }} />
        <Stack.Screen name="saved-foods" options={{ title: 'Saved foods' }} />
        <Stack.Screen name="workout-insights" options={{ title: 'Workout insights' }} />
        <Stack.Screen name="scan" options={{ title: 'Food photo' }} />
        <Stack.Screen name="barcode" options={{ title: 'Barcode' }} />
      </Stack.Protected>
      </Stack>
    {status === 'loading' || status === 'error' ? <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.lg }}>
      {status === 'loading' ? <ActivityIndicator color={theme.colors.accent} /> : <Text onPress={() => { void refresh(); }} style={{ color: theme.colors.text, textAlign: 'center' }}>{error ?? 'Could not load profile'} · Tap to retry</Text>}
    </View> : null}
  </>;
}
