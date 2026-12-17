import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

/**
 * Một hàng bật/tắt thiết bị hoặc chế độ.
 * label: chữ hiển thị. value/disabled/onValueChange: props của Switch.
 */
export function DeviceSwitch({ label, value, disabled, onValueChange }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch value={value} disabled={disabled} onValueChange={onValueChange} />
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
});
