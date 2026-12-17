import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet,
  Text, TouchableOpacity, View,
} from 'react-native';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { ref, onValue, query, orderByChild, limitToLast } from 'firebase/database';
import { db } from '../src/firebase';
import { api, subscribeNetworkRecovery } from '../src/api';
import { useAuth } from '../src/AuthContext';
import { colors } from '../src/theme';
import { Badge, EmptyState, ErrorBanner, RetryButton, ScreenLoading } from '../src/ui';
import { isDeviceOnline } from '../src/utils';

// Một thẻ ao: đăng ký lắng nghe realtime pondsLatest/{id}
function PondCard({ pond, onPress }) {
  const [latest, setLatest] = useState(pond.latest || null);
  const [unread, setUnread] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const unsubLatest = onValue(ref(db, `pondsLatest/${pond.id}`), (snap) =>
      setLatest(snap.val())
    );
    const q = query(ref(db, `alerts/${pond.id}`), orderByChild('ts'), limitToLast(50));
    const unsubAlerts = onValue(q, (snap) => {
      let n = 0;
      snap.forEach((child) => {
        if (child.val() && child.val().read === false) n += 1;
      });
      setUnread(n);
    });
    return () => {
      unsubLatest();
      unsubAlerts();
    };
  }, [pond.id]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const online = isDeviceOnline(latest, now);
  const fmt = (v, d = 1) => (typeof v === 'number' ? v.toFixed(d) : '--');
  const borderColor = unread > 0 ? colors.error : online ? colors.success : '#ccc';

  return (
    <TouchableOpacity style={[styles.card, { borderWidth: 2, borderColor }]} onPress={onPress}>
      <View style={styles.cardHead}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Text style={styles.cardName} numberOfLines={1}>{pond.name}</Text>
          {unread > 0 && (
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>{unread > 99 ? '99+' : unread}</Text>
            </View>
          )}
        </View>
        <Badge tone={online ? 'online' : 'offline'} label={online ? '● Online' : '○ Offline'} />
      </View>
      {!!pond.species && <Text style={styles.muted}>{pond.species}{pond.location ? ` · ${pond.location}` : ''}</Text>}
      {!!pond.photoUrl && (
        <Image
          source={{ uri: pond.photoUrl }}
          style={{ width: '100%', height: 150, borderRadius: 10, marginTop: 12 }}
          resizeMode="cover"
        />
      )}
      <View style={styles.metrics}>
        <Metric label="Nhiệt độ" value={`${fmt(latest?.temp)}°C`} />
        <Metric label="pH" value={fmt(latest?.ph, 2)} />
        <Metric label="Oxy" value={fmt(latest?.do, 2)} />
        <Metric label="Độ đục" value={`${fmt(latest?.turbidity, 0)}%`} />
      </View>
    </TouchableOpacity>
  );
}

const Metric = ({ label, value }) => (
  <View style={styles.metric}>
    <Text style={styles.metricValue}>{value}</Text>
    <Text style={styles.metricLabel}>{label}</Text>
  </View>
);

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [ponds, setPonds] = useState(null);
  const [latestMap, setLatestMap] = useState({});
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setPonds(await api('/ponds'));
    } catch (e) {
      setError(e.message);
      setPonds((old) => old || []);
    }
  }, []);

  // Tải lại mỗi khi quay về màn hình này (vd vừa thêm ao xong)
  useFocusEffect(useCallback(() => { if (user) load(); }, [user, load]));

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(() => {
      if (user) load();
    });

    return unsubscribe;
  }, [user, load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ponds?.length) {
      setLatestMap({});
      return undefined;
    }
    setLatestMap(Object.fromEntries(ponds.map((p) => [p.id, p.latest])));
    const unsubs = ponds.map((p) =>
      onValue(ref(db, `pondsLatest/${p.id}`), (snap) => {
        setLatestMap((prev) => ({ ...prev, [p.id]: snap.val() }));
      })
    );
    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [ponds]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 18 }}>
              <TouchableOpacity onPress={() => router.push('/add-pond')}>
                <Text style={styles.headerBtn}>＋ Thêm</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/profile')}>
                <Text style={styles.headerBtn}>👤</Text>
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      {ponds === null ? (
        <ScreenLoading label="Đang tải danh sách ao…" />
      ) : (
        <FlatList
          data={ponds}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={
            <View>
              <Text style={styles.hello}>Xin chào, {user?.displayName || user?.email}</Text>
              {!!error && <ErrorBanner message={error} />}
              {!!error && <RetryButton onPress={load} />}
              {ponds.length > 0 && (
                <View style={styles.summaryBar}>
                  <Text style={styles.summaryText}>
                    {ponds.filter((p) => isDeviceOnline(latestMap[p.id], now)).length} ao online / tổng {ponds.length} ao
                  </Text>
                </View>
              )}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              title={'Chưa có ao nào. Bấm "＋ Thêm" để tạo ao đầu tiên.'}
              hint="Mẹo: pondId phải trùng POND_ID trong firmware (vd pond1)."
            />
          }
          renderItem={({ item }) => (
            <PondCard pond={item} onPress={() => router.push({ pathname: '/pond/[id]', params: { id: item.id, name: item.name } })} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f8fb' },
  hello: { fontSize: 16, color: '#334', marginBottom: 12, fontWeight: '600' },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardName: { fontSize: 18, fontWeight: '700', color: '#0b3d5c' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  alertBadge: {
    backgroundColor: '#c0392b',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 5,
  },
  alertBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  summaryBar: {
    backgroundColor: '#e8f1f6',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  summaryText: { color: '#0b3d5c', fontWeight: '600', textAlign: 'center' },
  muted: { color: '#778', marginTop: 4, textAlign: 'center' },
  metrics: { flexDirection: 'row', marginTop: 14 },
  metric: { flex: 1, alignItems: 'center' },
  metricValue: { fontSize: 18, fontWeight: '700', color: '#0b6e99' },
  metricLabel: { fontSize: 12, color: '#778', marginTop: 2 },
  headerBtn: { color: '#fff', fontWeight: '700', fontSize: 15 },
  error: { color: '#c0392b', marginBottom: 10, textAlign: 'center' },
});
