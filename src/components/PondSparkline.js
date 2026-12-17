import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

/**
 * Biểu đồ 100 điểm gần nhất trên màn chi tiết ao.
 * metric: chỉ số đang chọn. points: mảng {value}. chartWidth: chiều rộng chart.
 */
export function PondSparkline({ metric, points, loading, chartWidth, onRefresh }) {
  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        <Text style={styles.title}>Biểu đồ {metric.label} (100 điểm gần nhất)</Text>
        <TouchableOpacity onPress={onRefresh}><Text style={styles.link}>Làm mới</Text></TouchableOpacity>
      </View>
      {loading ? (
        <ActivityIndicator style={{ margin: 30 }} color={metric.color} />
      ) : points.length < 2 ? (
        <Text style={styles.empty}>Chưa đủ dữ liệu. Hệ thống lưu 1 điểm/phút, hãy để Wokwi chạy thêm.</Text>
      ) : (
        <LineChart
          data={points}
          width={chartWidth}
          height={180}
          color={metric.color}
          thickness={2}
          hideDataPoints
          curved
          areaChart
          startFillColor={metric.color}
          endFillColor={metric.color}
          startOpacity={0.25}
          endOpacity={0.02}
          noOfSections={4}
          yAxisTextStyle={{ color: '#778', fontSize: 11 }}
          yAxisLabelWidth={36}
          rulesColor="#e3edf2"
          initialSpacing={0}
          spacing={Math.max(2, (chartWidth - 10) / Math.max(points.length, 1))}
          adjustToWidth
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginTop: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontWeight: '700', fontSize: 16, color: '#0b3d5c', marginBottom: 10 },
  link: { color: '#0b6e99', fontWeight: '600' },
  empty: { color: '#778', paddingVertical: 24, textAlign: 'center' },
});
