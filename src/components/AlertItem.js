import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStyles, useAppTheme } from '../theme';

const TYPE_ICON = {
  ph_low: 'flask-outline',
  ph_high: 'flask-outline',
  ph_normal: 'flask-outline',
  do_low: 'water-outline',
  do_high: 'water-outline',
  do_normal: 'water-outline',
  temp_high: 'thermometer-outline',
  temp_low: 'thermometer-outline',
  temp_normal: 'thermometer-outline',
  turbidity_high: 'cloudy-outline',
  turbidity_low: 'cloudy-outline',
  turbidity_normal: 'cloudy-outline',
  device_offline: 'cloud-offline-outline',
  device_online: 'wifi-outline',
};

function formatTime(ts) {
  if (!ts) return '--';
  const date = new Date(ts);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

/** Một cảnh báo cảm biến/thiết bị với trạng thái đã đọc và thời gian. */
export function AlertItem({ item, unread, onPress }) {
  const styles = useAppStyles(createStyles);
  const { colors, iconSize } = useAppTheme();
  const value = item.value != null && item.threshold != null
    ? `${item.value} / ${item.threshold}`
    : item.value != null
      ? String(item.value)
      : '';
  let statusText = '';
  let recovered = false;

  if (item.status === 'transition') {
    recovered = item.state === 'normal' || item.state === 'online';
    statusText = item.state === 'normal'
      ? 'Đã chuyển về Bình thường · đã gửi thông báo'
      : item.state === 'online'
        ? 'Thiết bị đã kết nối lại · đã gửi thông báo'
        : item.state === 'offline'
          ? 'Thiết bị mất kết nối · đã gửi thông báo'
          : `Trạng thái ${item.state === 'low' ? 'Thấp' : 'Cao'} · đã gửi thông báo`;
  } else if (item.status === 'recovered') {
    recovered = true;
    statusText = 'Đã hồi phục · không gửi thông báo';
  } else if (item.status === 'open') {
    statusText = 'Đã gửi thông báo';
  }

  return (
    <TouchableOpacity
      style={[
        styles.row,
        { backgroundColor: unread ? colors.surfaceAlt : colors.surface },
      ]}
      onPress={onPress}
      activeOpacity={unread ? 0.7 : 1}
      accessibilityRole="button"
      accessibilityLabel={`${item.message || item.type}${unread ? ', chưa đọc' : ', đã đọc'}`}
      accessibilityState={{ selected: !!unread }}
    >
      <View style={styles.iconWrap}>
        <Ionicons
          name={TYPE_ICON[item.type] || 'alert-circle-outline'}
          size={iconSize.xl}
          color={unread ? colors.warning : colors.primary}
        />
        {unread && <View style={[styles.dot, { backgroundColor: colors.danger }]} />}
      </View>
      <View style={styles.body}>
        <Text style={[styles.message, { color: colors.primaryDark }, unread && styles.unread]}>
          {item.message || item.type}
        </Text>
        {!!statusText && (
          <Text style={[styles.status, { color: recovered ? colors.success : colors.danger }]}>
            {statusText}
          </Text>
        )}
        {!!value && <Text style={[styles.meta, { color: colors.muted }]}>Giá trị / ngưỡng: {value}</Text>}
        <Text style={[styles.time, { color: colors.muted }]}>{formatTime(item.ts)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = ({ spacing, radius, shadow, typography }) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow,
  },
  iconWrap: { width: spacing.xl + spacing.lg, alignItems: 'center', paddingTop: spacing.xs },
  dot: { width: spacing.sm, height: spacing.sm, borderRadius: radius.pill, marginTop: spacing.xs },
  body: { flex: 1, paddingLeft: spacing.xs },
  message: { fontSize: typography.caption + 2 },
  unread: { fontWeight: '700' },
  status: { fontSize: typography.caption, fontWeight: '700', marginTop: spacing.xs },
  meta: { fontSize: typography.caption, marginTop: spacing.xs },
  time: { fontSize: typography.caption, marginTop: spacing.xs },
});
