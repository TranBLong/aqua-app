import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Đã xảy ra lỗi</Text>
          <Text style={styles.message}>
            App gặp sự cố khi hiển thị. Hãy thử tải lại.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => this.setState({ hasError: false })}
          >
            <Text style={styles.buttonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f2f8fb',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#c0392b',
  },
  message: {
    textAlign: 'center',
    marginVertical: 12,
    color: '#555',
  },
  button: {
    backgroundColor: '#0b6e99',
    padding: 12,
    borderRadius: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
  },
});
