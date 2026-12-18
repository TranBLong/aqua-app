import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, RefreshControl, StyleSheet,
  Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { api, subscribeNetworkRecovery } from '../../src/api';
import { EmptyState, ErrorBanner, RetryButton, ScreenLoading } from '../../src/ui';
import { AlertItem } from '../../src/components/AlertItem';
import { useAppStyles, useAppTheme } from '../../src/theme';

/** Màn danh sách cảnh báo với lọc chưa đọc và thao tác đánh dấu đã đọc. */
export default function AlertsScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing, iconSize } = useAppTheme();
  const { id, name } = useLocalSearchParams();
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const data = await api(`/ponds/${id}/alerts?limit=100`);
      setAlerts(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
      setAlerts((old) => old || []);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(load);
    return unsubscribe;
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const markRead = async (alertId) => {
    setAlerts((prev) =>
      (prev || []).map((a) => (a.id === alertId ? { ...a, read: true } : a))
    );
    try {
      await api(`/ponds/${id}/alerts/${alertId}/read`, { method: 'PATCH' });
    } catch (e) {
      setAlerts((prev) =>
        (prev || []).map((a) => (a.id === alertId ? { ...a, read: false } : a))
      );
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    setAlerts((prev) => (prev || []).map((a) => ({ ...a, read: true })));
    try {
      await api(`/ponds/${id}/alerts/read-all`, { method: 'POST' });
    } catch (e) {
      await load();
    } finally {
      setMarkingAll(false);
    }
  };

  const filtered = filter === 'unread'
    ? (alerts || []).filter((a) => !a.read)
    : (alerts || []);
  const unreadCount = (alerts || []).filter((a) => !a.read).length;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: name ? `Cảnh báo · ${name}` : 'Cảnh báo',
          headerRight: () => (
            <TouchableOpacity
              onPress={markAllRead}
              disabled={markingAll || unreadCount === 0}
              style={{ opacity: unreadCount === 0 ? 0.45 : 1 }}
              accessibilityRole="button"
              accessibilityLabel="Đánh dấu tất cả cảnh báo đã đọc"
              accessibilityState={{ disabled: markingAll || unreadCount === 0, busy: markingAll }}
            >
              <View style={styles.readAll}>
                <Ionicons name="checkmark-done-outline" size={iconSize.md} color={palette.onPrimary} />
                <Text style={[styles.headerBtn, { color: palette.onPrimary }]}>{markingAll ? '...' : 'Đọc hết'}</Text>
              </View>
            </TouchableOpacity>
          ),
        }}
      />

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterBtn, filter === 'all' && styles.filterActive]}
          onPress={() => setFilter('all')}
          accessibilityRole="button"
          accessibilityLabel="Tất cả cảnh báo"
          accessibilityState={{ selected: filter === 'all' }}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            Tất cả
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterBtn, filter === 'unread' && styles.filterActive]}
          onPress={() => setFilter('unread')}
          accessibilityRole="button"
          accessibilityLabel="Cảnh báo chưa đọc"
          accessibilityState={{ selected: filter === 'unread' }}
        >
          <Text style={[styles.filterText, filter === 'unread' && styles.filterTextActive]}>
            Chưa đọc{unreadCount > 0 ? ` (${unreadCount})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {alerts === null ? (
        <ScreenLoading label="Đang tải cảnh báo…" />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View>
              <ErrorBanner message={error} />
              {!!error && <RetryButton onPress={load} />}
              <EmptyState
                title={
                  error
                    ? 'Không tải được cảnh báo.'
                    : filter === 'unread'
                      ? 'Không còn cảnh báo chưa đọc.'
                      : 'Chưa có cảnh báo nào.'
                }
              />
            </View>
          }
          renderItem={({ item }) => (
            <AlertItem
              item={item}
              unread={!item.read}
              onPress={() => !item.read && markRead(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerBtn: { fontWeight: '700', fontSize: typography.caption + 2 },
  readAll: { minHeight: layout.touchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  filterRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  filterBtn: {
    minHeight: layout.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  filterActive: { backgroundColor: colors.primary },
  filterText: { color: colors.primaryDark, fontWeight: '600' },
  filterTextActive: { color: colors.onPrimary },
});
