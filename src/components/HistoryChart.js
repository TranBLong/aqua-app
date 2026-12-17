import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { formatMetricValue } from '../utils';

/**
 * Thẻ min/avg/max + biểu đồ lịch sử.
 * metric: chỉ số. rangeLabel: "24 giờ" | "7 ngày" | "30 ngày".
 */
export function HistoryChart({
  metric, metricKey, rangeLabel, stats, chartData, labeledChart, chartWidth, pointCount, intervalKey,
}) {
  const fmt = (value) => (value == null ? '--' : formatMetricValue(value, metricKey));
  return (
    <>
      <View style={styles.statsRow}>
        {['Min', 'Trung bình', 'Max'].map((label, index) => {
          const value = [stats.min, stats.avg, stats.max][index];
          return (
            <View key={label} style={styles.statCard}>
              <Text style={styles.statLabel}>{label}</Text>
              <Text style={[styles.statValue, { color: metric.color }]}>{fmt(value)}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Biểu đồ {metric.label} ({rangeLabel})</Text>
        {chartData.length < 2 ? (
          <Text style={styles.empty}>{'Chưa đủ dữ liệu (< 2 điểm). Hãy để thiết bị chạy thêm hoặc chọn khoảng rộng hơn.'}</Text>
        ) : (
          <LineChart
            data={labeledChart}
            width={chartWidth}
            height={200}
            color={metric.color}
            thickness={2}
            hideDataPoints={chartData.length > 40}
            curved
            areaChart
            startFillColor={metric.color}
            endFillColor={metric.color}
            startOpacity={0.25}
            endOpacity={0.02}
            noOfSections={4}
            yAxisTextStyle={{ color: '#778', fontSize: 11 }}
            yAxisLabelWidth={40}
            rulesColor="#e3edf2"
            initialSpacing={8}
            spacing={Math.max(2, (chartWidth - 32) / Math.max(labeledChart.length, 1))}
            xAxisLabelTextStyle={{ color: '#778', fontSize: 10 }}
            adjustToWidth
          />
        )}
        <Text style={styles.mutedCenter}>{pointCount} điểm · interval={intervalKey}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  statLabel: { color: '#778', fontSize: 12 },
  statValue: { fontSize: 18, fontWeight: '800', marginTop: 4 },
  panel: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14, marginTop: 14,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  panelTitle: { fontWeight: '700', fontSize: 15, color: '#0b3d5c', marginBottom: 10 },
  empty: { color: '#778', paddingVertical: 24, textAlign: 'center' },
  mutedCenter: { color: '#778', fontSize: 12, textAlign: 'center', marginTop: 8 },
});
