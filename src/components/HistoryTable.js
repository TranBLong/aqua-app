import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppStyles } from '../theme';
import { formatFull, formatMetricValue } from '../utils';

/** Một dòng bảng lịch sử. row: bản ghi cảm biến có ts, temp, ph, do, turbidity. */
export function HistoryRow({ row }) {
  const styles = useAppStyles(createStyles);
  return (
    <View style={styles.tableRow}>
      <Text style={[styles.td, { flex: 1.4 }]}>{formatFull(row.ts)}</Text>
      <Text style={styles.td}>{formatMetricValue(row.temp, 'temp')}</Text>
      <Text style={styles.td}>{formatMetricValue(row.ph, 'ph')}</Text>
      <Text style={styles.td}>{formatMetricValue(row.do, 'do')}</Text>
      <Text style={styles.td}>{formatMetricValue(row.turbidity, 'turbidity')}</Text>
    </View>
  );
}

/** Tiêu đề cột của bảng lịch sử. */
export function HistoryTableHead() {
  const styles = useAppStyles(createStyles);
  return (
    <View style={styles.tableHead}>
      <Text style={[styles.th, { flex: 1.4 }]}>Thời gian</Text>
      <Text style={styles.th}>°C</Text>
      <Text style={styles.th}>pH</Text>
      <Text style={styles.th}>DO</Text>
      <Text style={styles.th}>Đục</Text>
    </View>
  );
}

const createStyles = ({ colors, spacing, radius, typography }) => StyleSheet.create({
  tableHead: {
    flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.sm,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, marginTop: spacing.xs,
  },
  th: { flex: 1, fontWeight: '700', color: colors.primaryDark, fontSize: typography.caption, textAlign: 'center' },
  tableRow: {
    flexDirection: 'row', paddingVertical: spacing.sm, paddingHorizontal: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface,
  },
  td: { flex: 1, fontSize: typography.caption, color: colors.text, textAlign: 'center' },
});
