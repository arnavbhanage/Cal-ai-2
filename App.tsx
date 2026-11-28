import { StyleSheet, Text, View } from 'react-native';
import { AppErrorBoundary } from './src/core/AppErrorBoundary';

export default function App() {
  return <AppErrorBoundary><HomeScreen /></AppErrorBoundary>;
}

function HomeScreen() {
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>Fitness Tracker</Text>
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
