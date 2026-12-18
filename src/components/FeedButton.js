import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStyles, useAppTheme } from '../theme';

/**
 * Nút cho ăn. title do màn hình truyền để giữ đúng chữ cũ.
 * compact=false: nút trên màn ao (padding 14). compact=true: màn lịch (padding 15).
 */
export function FeedButton({ title, disabled, loading = false, onPress, variant = 'pond' }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette, iconSize } = useAppTheme();
  const isSchedule = variant === 'schedule';
  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: palette.warning }, isSchedule ? styles.schedule : styles.pond, disabled && styles.disabled]}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={palette.onPrimary} />
        ) : (
          <Ionicons name="fast-food-outline" size={iconSize.lg} color={palette.onPrimary} />
        )}
        <Text style={[styles.text, { color: palette.onPrimary }]}>{title}</Text>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = ({ spacing, radius, typography, layout }) => StyleSheet.create({
  btn: { minHeight: layout.controlHeight, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  pond: { padding: spacing.md, marginTop: spacing.md },
  schedule: { padding: spacing.lg },
  disabled: { opacity: 0.55 },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { fontWeight: '700', fontSize: typography.body },
});
