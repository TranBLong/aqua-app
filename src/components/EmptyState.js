import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStyles, useAppTheme } from '../theme';

/** Trạng thái danh sách rỗng với gợi ý và hành động tùy chọn. */
export function EmptyState({
  title,
  hint,
  iconName = 'water-outline',
  actionLabel,
  onAction,
}) {
  const styles = useAppStyles(createStyles);
  const { colors, iconSize } = useAppTheme();
  return (
    <View style={styles.container}>
      <Ionicons name={iconName} size={iconSize.hero} color={colors.primary} />
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {!!hint && <Text style={[styles.hint, { color: colors.muted }]}>{hint}</Text>}
      {!!actionLabel && !!onAction && (
        <TouchableOpacity
          style={[styles.action, { backgroundColor: colors.primary }]}
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text style={[styles.actionText, { color: colors.onPrimary }]}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const createStyles = ({ spacing, radius, typography, layout }) => StyleSheet.create({
  container: { alignItems: 'center', marginTop: spacing.xl, paddingHorizontal: spacing.lg },
  title: { textAlign: 'center', marginTop: spacing.sm, fontSize: typography.body, fontWeight: '600' },
  hint: { marginTop: spacing.sm, textAlign: 'center', fontSize: typography.caption },
  action: { minHeight: layout.touchTarget, marginTop: spacing.lg, minWidth: layout.emptyActionWidth, paddingHorizontal: spacing.lg, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontWeight: '700' },
});
