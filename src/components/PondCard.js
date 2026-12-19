import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { limitToLast, onValue, orderByChild, query, ref } from 'firebase/database';
import { db } from '../firebase';
import { Badge } from '../ui';
import { PondImage } from './PondImage';
import { useAppStyles, useAppTheme } from '../theme';
import { formatFull, isDeviceOnline, metricState } from '../utils';
import { METRICS } from '../constants';

/** Thẻ ao với ảnh dự phòng, trạng thái kết nối, cảnh báo và chỉ số. */
export function PondCard({ pond, latest, now, onPress }) {
  const styles = useAppStyles(createStyles);
  const { colors, iconSize } = useAppTheme();
  const [unread, setUnread] = useState(0);
  const online = isDeviceOnline(latest, now);

  useEffect(() => {
    const alertQuery = query(
      ref(db, `alerts/${pond.id}`),
      orderByChild('ts'),
      limitToLast(50)
    );
    const unsubscribe = onValue(alertQuery, (snapshot) => {
      let count = 0;
      snapshot.forEach((child) => {
        if (child.val()?.read === false) count += 1;
      });
      setUnread(count);
    });
    return unsubscribe;
  }, [pond.id]);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: unread ? colors.danger : colors.border },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ao ${pond.name}, ${online ? 'đang online' : 'đang offline'}${unread ? `, ${unread} cảnh báo chưa đọc` : ''}`}
    >
      <View style={styles.cardHead}>
        <Text style={[styles.cardName, { color: colors.primaryDark }]} numberOfLines={1}>
          {pond.name}
        </Text>
        <Badge
          tone={online ? 'online' : 'offline'}
          iconName={online ? 'checkmark-circle-outline' : 'ellipse-outline'}
          label={online ? 'Online' : 'Offline'}
        />
      </View>

      <Text style={[styles.muted, { color: colors.muted }]}>
        {latest?.ts
          ? `Dữ liệu gần nhất: ${formatFull(latest.ts)}`
          : 'Chưa nhận dữ liệu từ thiết bị'}
      </Text>

      {!!pond.species && (
        <Text style={[styles.muted, { color: colors.muted }]}>
          {pond.species}{pond.location ? ` · ${pond.location}` : ''}
        </Text>
      )}

      <PondImage uri={pond.photoUrl} style={styles.photo} />

      {unread > 0 && (
        <View style={[styles.alertNote, { backgroundColor: colors.dangerSurface }]}>
          <Ionicons name="alert-circle-outline" size={iconSize.sm} color={colors.danger} />
          <Text style={[styles.alertText, { color: colors.danger }]}>
            {unread > 99 ? '99+' : unread} cảnh báo chưa đọc
          </Text>
        </View>
      )}

      <View style={styles.metrics}>
        {METRICS.map((metric) => {
          const value = latest?.[metric.key];
          const state = metricState(metric.key, value, pond.thresholds);
          const color = state === 'low' || state === 'high'
            ? colors.danger
            : state === 'near'
              ? colors.warning
              : colors[metric.colorKey];
          const decimals = metric.key === 'temp'
            ? 1
            : metric.key === 'turbidity'
              ? 0
              : 2;
          return (
            <View key={metric.key} style={styles.metric}>
              <Ionicons name={metric.iconName} size={iconSize.sm} color={color} />
              <Text style={[styles.metricValue, { color }]}>
                {typeof value === 'number' ? value.toFixed(decimals) : '--'}
                {metric.unit ? ` ${metric.unit}` : ''}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.muted }]}>{metric.label}</Text>
            </View>
          );
        })}
      </View>
    </TouchableOpacity>
  );
}

const createStyles = ({ colors, spacing, radius, shadow, typography, layout }) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: layout.borderWidth,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  cardName: { flex: 1, fontSize: typography.subtitle, fontWeight: '700' },
  muted: { marginTop: spacing.xs, textAlign: 'center' },
  photo: { width: '100%', height: layout.pondCardImageHeight, borderRadius: radius.md, marginTop: spacing.md },
  alertNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.sm,
    marginTop: spacing.sm,
    padding: spacing.xs,
  },
  alertText: { fontWeight: '600', fontSize: typography.caption },
  metrics: { flexDirection: 'row', marginTop: spacing.md },
  metric: { flex: 1, alignItems: 'center', gap: spacing.xs },
  metricValue: { fontSize: typography.caption, fontWeight: '700' },
  metricLabel: { fontSize: typography.caption - 1 },
});
