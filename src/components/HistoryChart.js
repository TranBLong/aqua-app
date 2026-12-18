import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useAppStyles, useAppTheme } from '../theme';
import { formatMetricValue } from '../utils';

/**
 * Thẻ min/avg/max + biểu đồ lịch sử.
 * metric: chỉ số. rangeLabel: "24 giờ" | "7 ngày" | "30 ngày".
 */
export function HistoryChart({
  metric, metricKey, rangeLabel, stats, chartData, labeledChart, chartWidth, pointCount, intervalKey,
}) {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing, typography, layout } = useAppTheme();
  const metricColor = palette[metric.colorKey] || palette.primary;
  const fmt = (value) => (value == null ? '--' : formatMetricValue(value, metricKey));
  return (
    <>
      <View style={styles.statsRow}>
        {['Min', 'Trung bình', 'Max'].map((label, index) => {
          const value = [stats.min, stats.avg, stats.max][index];
          return (
            <View key={label} style={styles.statCard}>
              <Text style={styles.statLabel}>{label}</Text>
              <Text style={[styles.statValue, { color: metricColor }]}>{fmt(value)}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Biểu đồ {metric.label} ({rangeLabel})</Text>
        {chartData.length < 2 ? (
          <Text style={[styles.empty, { color: palette.muted }]}>{'Chưa đủ dữ liệu (< 2 điểm). Hãy để thiết bị chạy thêm hoặc chọn khoảng rộng hơn.'}</Text>
        ) : (
          <LineChart
            data={labeledChart}
            width={chartWidth}
            height={layout.historyChartHeight}
            color={metricColor}
            thickness={2}
            hideDataPoints={chartData.length > 40}
            curved
            areaChart
            startFillColor={metricColor}
            endFillColor={metricColor}
            startOpacity={0.25}
            endOpacity={0.02}
            noOfSections={4}
            yAxisTextStyle={{ color: palette.muted, fontSize: typography.caption }}
            yAxisLabelWidth={40}
            rulesColor={palette.border}
            initialSpacing={8}
            spacing={Math.max(2, (chartWidth - 32) / Math.max(labeledChart.length, 1))}
            xAxisLabelTextStyle={{ color: palette.muted, fontSize: typography.caption }}
            adjustToWidth
          />
        )}
        <Text style={[styles.mutedCenter, { color: palette.muted, marginTop: spacing.sm }]}>{pointCount} điểm · interval={intervalKey}</Text>
      </View>
    </>
  );
}

const createStyles = ({ colors: palette, spacing, radius, shadow, typography }) => StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  statCard: {
    flex: 1, backgroundColor: palette.surface, borderRadius: radius.md, padding: spacing.md, alignItems: 'center',
    ...shadow,
  },
  statLabel: { color: palette.muted, fontSize: typography.caption },
  statValue: { fontSize: typography.subtitle, fontWeight: '800', marginTop: spacing.xs },
  panel: {
    backgroundColor: palette.surface, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.md,
    ...shadow,
  },
  panelTitle: { fontWeight: '700', fontSize: typography.body, color: palette.primaryDark, marginBottom: spacing.sm },
  empty: { paddingVertical: spacing.xl, textAlign: 'center' },
  mutedCenter: { fontSize: typography.caption, textAlign: 'center' },
});
