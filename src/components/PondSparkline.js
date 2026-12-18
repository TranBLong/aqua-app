import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useAppStyles, useAppTheme } from '../theme';

/**
 * Biểu đồ 100 điểm gần nhất trên màn chi tiết ao.
 * metric: chỉ số đang chọn. points: mảng {value}. chartWidth: chiều rộng chart.
 */
export function PondSparkline({ metric, points, loading, chartWidth, onRefresh }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette, layout, typography } = useAppTheme();
  const metricColor = palette[metric.colorKey] || palette.primary;
  return (
    <View style={[styles.panel, { backgroundColor: palette.surface }]}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: palette.primaryDark }]}>Biểu đồ {metric.label} (100 điểm gần nhất)</Text>
        <TouchableOpacity onPress={onRefresh} accessibilityRole="button" accessibilityLabel="Làm mới biểu đồ">
          <Text style={[styles.link, { color: palette.primary }]}>Làm mới</Text>
        </TouchableOpacity>
      </View>
      {loading ? (
        <ActivityIndicator style={styles.loading} color={metricColor} />
      ) : points.length < 2 ? (
        <Text style={[styles.empty, { color: palette.muted }]}>Chưa đủ dữ liệu. Hệ thống lưu 1 điểm/phút, hãy để Wokwi chạy thêm.</Text>
      ) : (
        <LineChart
          data={points}
          width={chartWidth}
          height={layout.compactChartHeight}
          color={metricColor}
          thickness={2}
          hideDataPoints
          curved
          areaChart
          startFillColor={metricColor}
          endFillColor={metricColor}
          startOpacity={0.25}
          endOpacity={0.02}
          noOfSections={4}
          yAxisTextStyle={{ color: palette.muted, fontSize: typography.caption }}
          yAxisLabelWidth={36}
          rulesColor={palette.border}
          initialSpacing={0}
          spacing={Math.max(2, (chartWidth - 10) / Math.max(points.length, 1))}
          adjustToWidth
        />
      )}
    </View>
  );
}

const createStyles = ({ spacing, radius, typography, layout }) => StyleSheet.create({
  panel: { borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { flex: 1, fontWeight: '700', fontSize: typography.body, marginBottom: spacing.sm },
  link: { fontWeight: '600', minHeight: layout.touchTarget, textAlignVertical: 'center' },
  empty: { paddingVertical: spacing.xl, textAlign: 'center' },
  loading: { margin: spacing.xl },
});
