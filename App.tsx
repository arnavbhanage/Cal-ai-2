import { useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { AppErrorBoundary } from './src/core/AppErrorBoundary';

export default function App() {
  return <AppErrorBoundary><HomeScreen /></AppErrorBoundary>;
}

function HomeScreen() {
  const [simulateFailure, setSimulateFailure] = useState(false);
  if (simulateFailure) throw new Error('Temporary emulator recovery check');
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>Fitness Tracker</Text>
      <Button title="Simulate failure" onPress={() => setSimulateFailure(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121619',
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#F4F6F5',
  },
});
