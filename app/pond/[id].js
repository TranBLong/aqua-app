import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { DEVICES, METRICS, statusColors } from '../../src/constants';
import { colors } from '../../src/theme';
import { ErrorBanner, shared } from '../../src/ui';
import { usePondLatest } from '../../src/hooks/usePondLatest';
import { MetricTile } from '../../src/components/MetricTile';
import { DeviceSwitch } from '../../src/components/DeviceSwitch';
import { FeedButton } from '../../src/components/FeedButton';
import { PondSparkline } from '../../src/components/PondSparkline';

/** Màn chi tiết ao: số liệu realtime, biểu đồ ngắn và điều khiển thiết bị. */
export default function PondDetail() {
  const { id, name } = useLocalSearchParams();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [metricKey, setMetricKey] = useState('temp');
  const pond = usePondLatest(id, name);
  const metric = METRICS.find((item) => item.key === metricKey);
  const chartData = (pond.history || [])
    .filter((row) => typeof row[metricKey] === 'number')
    .map((row) => ({ value: row[metricKey] }));

  const mqttColor = pond.mqttConnected
    ? statusColors.online
    : pond.mqttStatus.connection === 'reconnecting'
      ? statusColors.reconnecting
      : statusColors.disconnected;

  return (
    <ScrollView style={shared.screen} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: pond.pondName }} />
      <View style={shared.rowBetween}>
        <Text style={[styles.badge, { color: pond.online ? statusColors.online : statusColors.offline }]}>
          {pond.online ? '● Thiết bị online' : '○ Thiết bị offline'}
        </Text>
        {pond.latest?.deviceAlert && <Text style={styles.warn}>⚠ Có cảnh báo</Text>}
      </View>
      <Text style={[styles.mqttBadge, { color: mqttColor }]}>
        {pond.mqttConnected
          ? '● MQTT: đã kết nối'
          : pond.mqttStatus.connection === 'reconnecting'
            ? '◌ MQTT: đang kết nối lại'
            : '○ MQTT: mất kết nối'}
      </Text>

      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: '/alerts/[id]', params: { id, name } })}>
          <Text style={styles.actionText}>🔔 Cảnh báo{pond.unreadCount > 0 ? ` (${pond.unreadCount})` : ''}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: '/thresholds/[id]', params: { id, name } })}>
          <Text style={styles.actionText}>⚙️ Ngưỡng</Text>
        </TouchableOpacity>
      </View>
      <View style={[styles.actionRow, { marginTop: 8 }]}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: '/schedules/[id]', params: { id, name } })}>
          <Text style={styles.actionText}>📅 Lịch cho ăn</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: '/edit-pond/[id]', params: { id } })}>
          <Text style={styles.actionText}>✏️ Sửa ao</Text>
        </TouchableOpacity>
      </View>

      <ErrorBanner message={pond.historyError} />

      {/* Hiển thị thời gian nhận dữ liệu cảm biến gần nhất */}
      <View style={styles.lastUpdateContainer}>
        <Text
          style={[
            styles.lastUpdateText,
            {
              color:
                pond.lastUpdateAt &&
                pond.now - pond.lastUpdateAt > 30000
                  ? colors.error
                  : '#0b6e99',
            },
          ]}
        >
          {pond.lastUpdateAt
            ? `Cập nhật lần cuối: ${Math.floor(
                (pond.now - pond.lastUpdateAt) / 1000
              )} giây trước`
            : 'Đang chờ dữ liệu cảm biến...'}
        </Text>
      </View>

      <View style={styles.grid}>
        {METRICS.map((item) => (
          <MetricTile
            key={item.key}
            metric={item}
            value={pond.displayLatest?.[item.key]}
            thresholds={pond.thresholds}
            selected={metricKey === item.key}
            onPress={() => setMetricKey(item.key)}
          />
        ))}
      </View>

      <PondSparkline
        metric={metric}
        points={chartData}
        loading={pond.history === null}
        chartWidth={width - 100}
        onRefresh={pond.loadHistory}
      />

      <TouchableOpacity
        style={styles.historyLink}
        onPress={() => router.push({ pathname: '/history/[id]', params: { id, name: pond.pondName || name } })}
      >
        <Text style={styles.historyLinkText}>📈 Xem lịch sử chi tiết</Text>
      </TouchableOpacity>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Điều khiển thiết bị</Text>
        <DeviceSwitch
          label="🤖 Chế độ tự động"
          value={pond.isAuto}
          loading={!!pond.pendingCommands.mode}
          disabled={!pond.online || pond.busyKey === 'mode'}
          onValueChange={(value) =>
            pond.sendCommand('mode', {
              mode: value ? 'auto' : 'manual',
            })
          }
        />
        <Text style={styles.hint}>
          Tự động: bật sục khí khi oxy thấp, bật bơm khi nước đục. Bật/tắt tay bên dưới sẽ chuyển sang chế độ thủ công.
        </Text>
        {DEVICES.map((device) => (
          <DeviceSwitch
            key={device.key}
            label={`${device.icon} ${device.label}`}
            value={!!pond.displayLatest?.[device.key]}
            loading={!!pond.pendingCommands[device.key]}
            disabled={!pond.online || pond.busyKey === device.key}
            onValueChange={(value) =>
              pond.sendCommand(device.key, {
                device: device.key,
                state: value,
              })
            }
          />
        ))}
        <FeedButton
          title={pond.displayLatest?.feeder ? '🍤 Đang cho ăn...' : '🍤 Cho ăn ngay'}
          disabled={!pond.online || pond.busyKey === 'feeder'}
          onPress={() => pond.sendCommand('feeder', { device: 'feeder', state: true })}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  badge: { fontWeight: '700', fontSize: 15 },
  mqttBadge: { fontSize: 13, fontWeight: '700', marginTop: 6 },
  warn: { color: colors.error, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: {
    flex: 1, backgroundColor: '#fff', borderRadius: 10, paddingVertical: 12,
    alignItems: 'center', borderWidth: 1, borderColor: '#cde0ea',
  },
  actionText: { color: '#0b3d5c', fontWeight: '700', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  historyLink: {
    backgroundColor: '#fff', borderRadius: 10, paddingVertical: 14,
    alignItems: 'center', marginTop: 12, borderWidth: 1, borderColor: '#cde0ea',
  },
  historyLinkText: { color: '#0b6e99', fontWeight: '700', fontSize: 15 },
  panel: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginTop: 16 },
  panelTitle: { fontWeight: '700', fontSize: 16, color: '#0b3d5c', marginBottom: 10 },
  hint: { color: '#889', fontSize: 12, marginBottom: 6 },
  lastUpdateContainer: {
    marginTop: 10,
    marginBottom: 4,
  },
  lastUpdateText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
