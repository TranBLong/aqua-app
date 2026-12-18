import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { HISTORY_INTERVALS, HISTORY_PRESETS, METRICS } from '../../src/constants';
import { ErrorBanner, FilterChip, RetryButton, ScreenLoading, shared } from '../../src/ui';
import { usePondHistory } from '../../src/hooks/usePondHistory';
import { HistoryChart } from '../../src/components/HistoryChart';
import { HistoryRow, HistoryTableHead } from '../../src/components/HistoryTable';
import { useAppStyles, useAppTheme } from '../../src/theme';

/** Màn lịch sử cảm biến: lọc thời gian, biểu đồ, bảng và xuất CSV. */
/** Màn lịch sử cảm biến với bộ lọc thời gian, biểu đồ và xuất CSV. */
export default function HistoryScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing, iconSize } = useAppTheme();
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
                  activeColor={palette[item.colorKey]}
                  onPress={() => history.setMetric(item.key)}
                />
              ))}
            </View>
            <TouchableOpacity
              style={[styles.exportBtn, history.exporting && { opacity: 0.6 }]}
              onPress={history.exportCsv}
              disabled={history.exporting}
              accessibilityRole="button"
              accessibilityLabel="Xuất dữ liệu lịch sử thành CSV"
              accessibilityState={{ disabled: history.exporting, busy: history.exporting }}
            >
              {history.exporting
                ? <ActivityIndicator color={palette.onPrimary} />
                : (
                  <View style={styles.exportContent}>
                    <Ionicons name="download-outline" size={iconSize.lg} color={palette.onPrimary} />
                    <Text style={[styles.exportText, { color: palette.onPrimary }]}>Xuất CSV</Text>
                  </View>
                )}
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
                <Text style={[styles.sectionLabel, { color: palette.primaryDark }]}>Bảng dữ liệu (tối đa 200 dòng gần nhất)</Text>
                <HistoryTableHead />
              </>
            )}
          </View>
        }
        renderItem={({ item }) => <HistoryRow row={item} />}
        ListEmptyComponent={history.data !== null ? <Text style={[styles.empty, { color: palette.muted }]}>Không có dữ liệu trong khoảng đã chọn.</Text> : null}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl }}
        style={[shared.screen, { backgroundColor: palette.background }]}
      />
    </View>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  sectionLabel: { fontWeight: '700', color: colors.primaryDark, marginTop: spacing.md, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xs },
  exportContent: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  exportBtn: {
    minHeight: layout.controlHeight, backgroundColor: colors.success, borderRadius: radius.md, padding: spacing.md,
    alignItems: 'center', justifyContent: 'center', marginTop: spacing.md, marginBottom: spacing.sm,
  },
  exportText: { fontWeight: '700', fontSize: typography.body },
  empty: { paddingVertical: spacing.xl, textAlign: 'center' },
});
