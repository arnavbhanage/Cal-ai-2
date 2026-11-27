import { Component, type PropsWithChildren } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';

export class AppErrorBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <View style={styles.screen}>
          <Text accessibilityRole="header" style={styles.title}>This screen couldn’t open</Text>
          <Button title="Try again" onPress={() => this.setState({ failed: false })} />
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#121619',
    padding: 24,
    gap: 16,
  },
  title: { color: '#F4F6F5', fontSize: 22, textAlign: 'center' },
});
