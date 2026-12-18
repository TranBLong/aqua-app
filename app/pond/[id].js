import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { DEVICES, METRICS } from '../../src/constants';
import { ErrorBanner, Badge, shared } from '../../src/ui';
import { usePondLatest } from '../../src/hooks/usePondLatest';
import { MetricTile } from '../../src/components/MetricTile';
import { DeviceSwitch } from '../../src/components/DeviceSwitch';
import { FeedButton } from '../../src/components/FeedButton';
import { PondSparkline } from '../../src/components/PondSparkline';
import { Toast } from '../../src/components/Toast';
import { useAppStyles, useAppTheme } from '../../src/theme';

/** Màn chi tiết ao: trạng thái kết nối, chỉ số, biểu đồ và điều khiển. */
export default function PondDetail() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing, iconSize } = useAppTheme();
  const { id, name } = useLocalSearchParams();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [metricKey, setMetricKey] = useState('temp');
  const pond = usePondLatest(id, name);
  const metric = METRICS.find((item) => item.key === metricKey);
  const chartData = (pond.history || [])
    .filter((row) => typeof row[metricKey] === 'number')
    .map((row) => ({ value: row[metricKey] }));
  const mqttLabel = pond.mqttConnected
    ? 'MQTT đã kết nối'
    : pond.mqttStatus.connection === 'reconnecting'
      ? 'MQTT đang kết nối lại'
      : 'MQTT mất kết nối';
  const mqttIcon = pond.mqttConnected
    ? 'wifi'
    : pond.mqttStatus.connection === 'reconnecting'
      ? 'sync-outline'
      : 'cloud-offline-outline';

  const sendWithHaptic = (key, body) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      .catch((error) => console.warn('[haptics] Không phát được rung:', error.message));
    pond.sendCommand(key, body);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <ScrollView
        style={[shared.screen, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.content}
      >
        <Stack.Screen options={{ title: pond.pondName }} />

        <View style={styles.header}>
          <Text style={[styles.pondName, { color: palette.primaryDark }]}>{pond.pondName}</Text>
          <View style={styles.badges}>
            <Badge
              tone={pond.online ? 'online' : 'offline'}
              iconName={pond.online ? 'checkmark-circle-outline' : 'ellipse-outline'}
              label={pond.online ? 'Online' : 'Offline'}
            />
            <Badge
              tone={pond.mqttConnected ? 'mqtt' : 'muted'}
              iconName={mqttIcon}
              label={mqttLabel}
            />
          </View>
        </View>
        {!!pond.displayLatest?.deviceAlert && (
          <View style={[styles.alert, { backgroundColor: palette.warningSurface }]}>
            <Ionicons name="alert-circle-outline" size={iconSize.md} color={palette.warning} />
            <Text style={[styles.alertText, { color: palette.warning }]}>Có cảnh báo cảm biến</Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => router.push({ pathname: '/alerts/[id]', params: { id, name } })}
            accessibilityRole="button"
            accessibilityLabel={`Mở cảnh báo${pond.unreadCount ? `, ${pond.unreadCount} chưa đọc` : ''}`}
          >
            <Ionicons name="notifications-outline" size={iconSize.lg} color={palette.primary} />
            <Text style={[styles.actionText, { color: palette.primaryDark }]}>
              Cảnh báo{pond.unreadCount > 0 ? ` (${pond.unreadCount})` : ''}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => router.push({ pathname: '/thresholds/[id]', params: { id, name } })}
            accessibilityRole="button"
            accessibilityLabel="Chỉnh ngưỡng cảnh báo"
          >
            <Ionicons name="options-outline" size={iconSize.lg} color={palette.primary} />
            <Text style={[styles.actionText, { color: palette.primaryDark }]}>Ngưỡng</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => router.push({ pathname: '/schedules/[id]', params: { id, name } })}
            accessibilityRole="button"
            accessibilityLabel="Mở lịch cho ăn"
          >
            <Ionicons name="calendar-outline" size={iconSize.lg} color={palette.primary} />
            <Text style={[styles.actionText, { color: palette.primaryDark }]}>Lịch cho ăn</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => router.push({ pathname: '/edit-pond/[id]', params: { id } })}
            accessibilityRole="button"
            accessibilityLabel="Chỉnh sửa ao"
          >
            <Ionicons name="create-outline" size={iconSize.lg} color={palette.primary} />
            <Text style={[styles.actionText, { color: palette.primaryDark }]}>Sửa ao</Text>
          </TouchableOpacity>
        </View>

        <ErrorBanner message={pond.historyError} />
        <View style={styles.lastUpdateContainer}>
          <Ionicons name="time-outline" size={iconSize.sm} color={palette.muted} />
          <Text style={[styles.lastUpdateText, {
            color: pond.lastUpdateAt && pond.now - pond.lastUpdateAt > 30000
              ? palette.danger
              : palette.primary,
          }]}>
            {pond.lastUpdateAt
              ? `Cập nhật lần cuối: ${Math.floor((pond.now - pond.lastUpdateAt) / 1000)} giây trước`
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
          chartWidth={width - spacing.xl * 2}
          onRefresh={pond.loadHistory}
        />

        <TouchableOpacity
          style={[styles.historyLink, { backgroundColor: palette.surface, borderColor: palette.border }]}
          onPress={() => router.push({ pathname: '/history/[id]', params: { id, name: pond.pondName || name } })}
          accessibilityRole="button"
          accessibilityLabel="Xem lịch sử cảm biến chi tiết"
        >
          <Ionicons name="analytics-outline" size={iconSize.lg} color={palette.primary} />
          <Text style={[styles.historyLinkText, { color: palette.primary }]}>Xem lịch sử chi tiết</Text>
        </TouchableOpacity>

        <View style={[styles.panel, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.panelTitle, { color: palette.primaryDark }]}>Điều khiển thiết bị</Text>
          <DeviceSwitch
            label="Chế độ tự động"
            iconName="sync-outline"
            value={pond.isAuto}
            loading={!!pond.pendingCommands.mode}
            disabled={!pond.online || !!pond.pendingCommands.mode}
            onValueChange={(value) => sendWithHaptic('mode', { mode: value ? 'auto' : 'manual' })}
          />
          <Text style={[styles.hint, { color: palette.muted }]}>
            Tự động: bật sục khí khi oxy thấp, bật bơm khi nước đục. Bật/tắt thiết bị sẽ chuyển sang chế độ thủ công.
          </Text>
          {DEVICES.map((device) => (
            <DeviceSwitch
              key={device.key}
              label={device.label}
              iconName={device.iconName}
              value={!!pond.displayLatest?.[device.key]}
              loading={!!pond.pendingCommands[device.key]}
              disabled={!pond.online || !!pond.pendingCommands[device.key]}
              onValueChange={(value) => sendWithHaptic(device.key, {
                device: device.key,
                state: value,
              })}
            />
          ))}
          <FeedButton
            title={pond.pendingCommands.feeder
              ? 'Đang chờ xác nhận...'
              : pond.displayLatest?.feeder
                ? 'Đang cho ăn...'
                : 'Cho ăn ngay'}
            loading={!!pond.pendingCommands.feeder}
            disabled={!pond.online || !!pond.pendingCommands.feeder}
            onPress={() => sendWithHaptic('feeder', { device: 'feeder', state: true })}
          />
        </View>
      </ScrollView>
      <Toast toast={pond.toast} onDismiss={pond.dismissToast} />
    </View>
  );
}

const createStyles = ({ spacing, radius, typography, layout }) => StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xl },
  header: { gap: spacing.sm, marginBottom: spacing.sm },
  pondName: { fontSize: typography.title, fontWeight: '800' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  alert: { minHeight: layout.alertHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: radius.sm, padding: spacing.sm },
  alertText: { fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  actionBtn: { flex: 1, minHeight: layout.controlHeight, flexDirection: 'row', gap: spacing.xs, borderRadius: radius.md, paddingHorizontal: spacing.sm, alignItems: 'center', justifyContent: 'center', borderWidth: layout.borderWidth },
  actionText: { fontWeight: '700', fontSize: typography.caption },
  lastUpdateContainer: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md, marginBottom: spacing.xs },
  lastUpdateText: { flex: 1, fontSize: typography.caption, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm, marginTop: spacing.sm },
  historyLink: { minHeight: layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md, borderWidth: layout.borderWidth },
  historyLinkText: { fontWeight: '700', fontSize: typography.caption + 2 },
  panel: { borderWidth: layout.borderWidth, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.lg },
  panelTitle: { fontWeight: '700', fontSize: typography.body, marginBottom: spacing.sm },
  hint: { fontSize: typography.caption, marginBottom: spacing.xs, lineHeight: typography.captionLineHeight },
});
