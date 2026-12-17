import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatFull, formatMetricValue } from '../utils';

/** Một dòng bảng lịch sử. row: bản ghi cảm biến có ts, temp, ph, do, turbidity. */
export function HistoryRow({ row }) {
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

const styles = StyleSheet.create({
  tableHead: {
    flexDirection: 'row', backgroundColor: '#e8f1f6', borderRadius: 8,
    paddingVertical: 8, paddingHorizontal: 6, marginTop: 4,
  },
  th: { flex: 1, fontWeight: '700', color: '#0b3d5c', fontSize: 12, textAlign: 'center' },
  tableRow: {
    flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 6,
    borderBottomWidth: 1, borderBottomColor: '#e8eef2', backgroundColor: '#fff',
  },
  td: { flex: 1, fontSize: 12, color: '#223', textAlign: 'center' },
});
