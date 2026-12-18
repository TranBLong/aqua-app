import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { spacing, useAppStyles, useAppTheme } from '../theme';
import { formatMetricValue, metricState } from '../utils';

/**
 * Ô một chỉ số cảm biến. Bấm để chọn chỉ số vẽ biểu đồ.
 * metric: { key, label, unit }. value: số hoặc undefined. selected: đang chọn.
 */
export function MetricTile({ metric, value, thresholds, selected, onPress }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette, iconSize } = useAppTheme();
  const state = metricState(metric.key, value, thresholds);
  const color = state === 'low' || state === 'high'
    ? palette.danger
    : state === 'near'
      ? palette.warning
      : state === 'normal'
        ? palette.success
        : palette[metric.colorKey];
  const stateLabel = state === 'low'
    ? 'Thấp'
    : state === 'high'
      ? 'Cao'
      : state === 'near'
        ? 'Gần ngưỡng'
        : state === 'normal'
          ? 'Bình thường'
          : '';
  const surfaceColor = state === 'low' || state === 'high'
    ? palette.dangerSurface
    : state === 'near'
      ? palette.warningSurface
      : state === 'normal'
        ? palette.successSurface
        : palette.surface;
  const colorProgress = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    colorProgress.setValue(0);
    Animated.timing(colorProgress, {
      toValue: 1,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [colorProgress, state]);

  return (
    <TouchableOpacity
      style={styles.tileTouch}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${metric.label}: ${typeof value === 'number' ? formatMetricValue(value, metric.key) : 'chưa có dữ liệu'} ${metric.unit}. ${stateLabel}`}
      accessibilityState={{ selected: !!selected }}
      hitSlop={spacing.xs}
    >
      <Animated.View
        style={[
          styles.tile,
          {
            backgroundColor: colorProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [palette.surface, surfaceColor],
            }),
            borderColor: selected ? color : palette.border,
          },
        ]}
      >
        <View style={styles.tileContent}>
          <Ionicons name={metric.iconName} size={iconSize.lg} color={color} />
          <Text style={[styles.value, { color }]}>
            {typeof value === 'number' ? formatMetricValue(value, metric.key) : '--'}
            {!!metric.unit && <Text style={[styles.unit, { color: palette.muted }]}> {metric.unit}</Text>}
          </Text>
          <Text style={[styles.label, { color: palette.text }]}>{metric.label}</Text>
          {!!stateLabel && <Text style={[styles.state, { color }]}>{stateLabel}</Text>}
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const createStyles = ({ spacing: space, radius: corners, typography: type, layout }) => StyleSheet.create({
  tileTouch: { width: '48%', minHeight: layout.metricTileHeight },
  tile: {
    flex: 1,
    borderRadius: corners.md,
    padding: space.md,
    borderWidth: layout.borderWidth,
  },
  tileContent: { flex: 1, alignItems: 'flex-start', justifyContent: 'center', gap: space.xs },
  value: { fontSize: type.title, fontWeight: '800' },
  unit: { fontSize: type.caption, fontWeight: '500' },
  label: { marginTop: space.xs },
  state: { fontSize: type.caption, fontWeight: '700', marginTop: space.xs },
});
