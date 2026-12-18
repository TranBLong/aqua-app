import React from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStyles, useAppTheme } from '../theme';

/**
 * Một hàng bật/tắt thiết bị hoặc chế độ.
 * label: chữ hiển thị. value/disabled/onValueChange: props của Switch.
 */
export function DeviceSwitch({
  label,
  iconName,
  value,
  disabled,
  loading = false,
  onValueChange,
}) {
  const styles = useAppStyles(createStyles);
  const { colors: palette, iconSize } = useAppTheme();
  return (
    <View style={styles.row}>
      <View style={styles.labelContainer}>
        {iconName && <Ionicons name={iconName} size={iconSize.lg} color={palette.primary} />}
        <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      </View>
      {loading && <ActivityIndicator size="small" color={palette.primary} />}
      <Switch
        value={value}
        disabled={disabled || loading}
        onValueChange={onValueChange}
        trackColor={{ false: palette.border, true: palette.success }}
        thumbColor={palette.surface}
        accessibilityLabel={label}
        accessibilityRole="switch"
        accessibilityState={{ checked: !!value, disabled: !!(disabled || loading), busy: !!loading }}
      />
    </View>
  );
}

const createStyles = ({ spacing, typography, layout }) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: layout.rowHeight,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  label: { fontSize: typography.body, flexShrink: 1 },
  labelContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
