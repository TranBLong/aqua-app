import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { HISTORY_INTERVALS, HISTORY_PRESETS, METRICS } from '../../src/constants';
import { ErrorBanner, FilterChip, RetryButton, ScreenLoading, shared } from '../../src/ui';
import { usePondHistory } from '../../src/hooks/usePondHistory';
import { HistoryChart } from '../../src/components/HistoryChart';
import { HistoryRow, HistoryTableHead } from '../../src/components/HistoryTable';

/** Màn lịch sử cảm biến: lọc thời gian, biểu đồ, bảng và xuất CSV. */
export default function HistoryScreen() {
  const { id, name } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const history = usePondHistory(id);
  const metric = METRICS.find((item) => item.key === history.metric);
  const rangeLabel = HISTORY_PRESETS.find((item) => item.key === history.range)?.label;

  return (
    <View style={shared.screen}>
      <Stack.Screen options={{ title: name ? `Lịch sử · ${name}` : 'Lịch sử' }} />
      <FlatList
        data={history.tableRows}
        keyExtractor={(item, index) => `${item.ts}-${index}`}
        refreshControl={<RefreshControl refreshing={history.refreshing} onRefresh={history.onRefresh} />}
        ListHeaderComponent={
          <View>
            <Text style={styles.sectionLabel}>Khoảng thời gian</Text>
            <View style={styles.chipRow}>
              {HISTORY_PRESETS.map((preset) => (
                <FilterChip
                  key={preset.key}
                  label={preset.label}
                  active={history.range === preset.key}
                  onPress={() => history.onSelectRange(preset.key)}
                />
              ))}
            </View>
            <Text style={styles.sectionLabel}>Độ phân giải</Text>
            <View style={styles.chipRow}>
              {HISTORY_INTERVALS.map((item) => (
                <FilterChip
                  key={item.key}
                  label={item.label}
                  active={history.intervalKey === item.key}
                  onPress={() => history.onSelectInterval(item.key)}
                />
              ))}
            </View>
            <Text style={styles.sectionLabel}>Chỉ số</Text>
            <View style={styles.chipRow}>
              {METRICS.map((item) => (
                <FilterChip
                  key={item.key}
                  label={item.label}
                  active={history.metric === item.key}
                  activeColor={item.color}
                  onPress={() => history.setMetric(item.key)}
                />
              ))}
            </View>
            <TouchableOpacity
              style={[styles.exportBtn, history.exporting && { opacity: 0.6 }]}
              onPress={history.exportCsv}
              disabled={history.exporting}
            >
              {history.exporting ? <ActivityIndicator color="#fff" /> : <Text style={styles.exportText}>📥 Xuất CSV</Text>}
            </TouchableOpacity>
            <ErrorBanner message={history.error} />
            {!!history.error && (
              <RetryButton onPress={history.onRefresh} busy={history.refreshing} />
            )}
            {history.data === null && <ScreenLoading label="Đang tải lịch sử…" />}
            {history.data !== null && (
              <>
                <HistoryChart
                  metric={metric}
                  metricKey={history.metric}
                  rangeLabel={rangeLabel}
                  stats={history.stats}
                  chartData={history.chartData}
                  labeledChart={history.labeledChart}
                  chartWidth={width - 48}
                  pointCount={history.data.length}
                  intervalKey={history.intervalKey}
                />
                <Text style={styles.sectionLabel}>Bảng dữ liệu (tối đa 200 dòng gần nhất)</Text>
                <HistoryTableHead />
              </>
            )}
          </View>
        }
        renderItem={({ item }) => <HistoryRow row={item} />}
        ListEmptyComponent={history.data !== null ? <Text style={styles.empty}>Không có dữ liệu trong khoảng đã chọn.</Text> : null}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionLabel: { fontWeight: '700', color: '#0b3d5c', marginTop: 12, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  exportBtn: {
    backgroundColor: '#1b7f45', borderRadius: 10, padding: 14,
    alignItems: 'center', marginTop: 14, marginBottom: 8,
  },
  exportText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  empty: { color: '#778', paddingVertical: 24, textAlign: 'center' },
});
