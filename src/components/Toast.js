import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStyles, useAppTheme } from '../theme';

/** Thông báo ngắn có thể đọc được bởi trình đọc màn hình. */
export function Toast({ toast, onDismiss }) {
  const styles = useAppStyles(createStyles);
  const { colors, iconSize } = useAppTheme();
  if (!toast) return null;

  const config = {
    success: { icon: 'checkmark-circle', color: colors.success },
    warning: { icon: 'alert-circle', color: colors.warning },
    error: { icon: 'close-circle', color: colors.danger },
  }[toast.type] || { icon: 'information-circle', color: colors.primary };

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <TouchableOpacity
        style={[styles.toast, { backgroundColor: colors.surface, borderColor: config.color }]}
        onPress={onDismiss}
        accessibilityRole="alert"
        accessibilityLabel={toast.message}
        accessibilityHint="Chạm để đóng thông báo"
      >
        <Ionicons name={config.icon} size={iconSize.xl} color={config.color} />
        <Text style={[styles.message, { color: colors.text }]}>{toast.message}</Text>
        <Ionicons name="close" size={iconSize.md} color={colors.muted} />
      </TouchableOpacity>
    </View>
  );
}

const createStyles = ({ spacing, radius, shadow, typography, layout }) => StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  toast: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    minHeight: layout.rowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: layout.borderWidth,
    borderRadius: radius.md,
    ...shadow,
  },
  message: { flex: 1, fontSize: typography.caption, fontWeight: '600' },
});
