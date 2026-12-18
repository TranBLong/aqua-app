import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAppStyles, useAppTheme } from '../theme';

function ErrorFallback({ onRetry }) {
  const styles = useAppStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.danger }]}>Đã xảy ra lỗi</Text>
      <Text style={[styles.message, { color: colors.text }]}>
        App gặp sự cố khi hiển thị. Hãy thử tải lại.
      </Text>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: colors.primary }]}
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel="Thử tải lại màn hình"
      >
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Thử lại</Text>
      </TouchableOpacity>
    </View>
  );
}

export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback onRetry={() => this.setState({ hasError: false })} />
      );
    }

    return this.props.children;
  }
}

const createStyles = ({ spacing, radius, typography, layout }) => StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  title: {
    fontSize: typography.subtitle,
    fontWeight: '700',
  },
  message: {
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  button: {
    minHeight: layout.touchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    justifyContent: 'center',
  },
  buttonText: {
    fontWeight: '700',
  },
});
