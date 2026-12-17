import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

/**
 * Một hàng bật/tắt thiết bị hoặc chế độ.
 * label: chữ hiển thị. value/disabled/onValueChange: props của Switch.
 */
export function DeviceSwitch({
  label,
  value,
  disabled,
  loading = false,
  onValueChange,
}) {
  return (
    <View style={styles.row}>
      <View style={styles.labelContainer}>
        <Text style={styles.label}>{label}</Text>

        {loading && (
          <Text style={styles.loadingText}>
            Đang gửi...
          </Text>
        )}
      </View>

      <Switch
        value={value}
        disabled={disabled || loading}
        onValueChange={onValueChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  label: { fontSize: 16, color: '#223' },
  labelContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#0b6e99',
    fontWeight: '700',
  },
});
