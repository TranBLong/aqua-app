import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors } from '../theme';
import { formatMetricValue, metricState } from '../utils';
import { statusColors } from '../constants';

/**
 * Ô một chỉ số cảm biến. Bấm để chọn chỉ số vẽ biểu đồ.
 * metric: { key, label, unit }. value: số hoặc undefined. selected: đang chọn.
 */
export function MetricTile({ metric, value, thresholds, selected, onPress }) {
  const state = metricState(metric.key, value, thresholds);
  const color = state === 'low' || state === 'high'
    ? colors.error
    : state === 'normal'
      ? statusColors.normal
      : colors.primary;
  const stateLabel = state === 'low' ? 'Thấp' : state === 'high' ? 'Cao' : state === 'normal' ? 'Bình thường' : '';

  return (
    <TouchableOpacity
      style={[styles.tile, selected && { borderColor: metric.color, borderWidth: 2 }]}
      onPress={onPress}
    >
      <Text style={[styles.value, { color }]}>
        {typeof value === 'number' ? formatMetricValue(value, metric.key) : '--'}
        <Text style={styles.unit}> {metric.unit}</Text>
      </Text>
      <Text style={styles.label}>{metric.label}</Text>
      {!!stateLabel && <Text style={styles.state}>{stateLabel}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  value: { fontSize: 24, fontWeight: '800' },
  unit: { fontSize: 13, fontWeight: '500', color: '#778' },
  label: { color: '#778', marginTop: 4 },
  state: { color: '#0b6e99', fontSize: 12, fontWeight: '700', marginTop: 4 },
});
