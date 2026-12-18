import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { ref, onValue, query, orderByChild, limitToLast } from 'firebase/database';
import { db } from '../src/firebase';
import { api, subscribeNetworkRecovery } from '../src/api';
import { useAuth } from '../src/AuthContext';
import { colors } from '../src/theme';
import { Badge, EmptyState, ErrorBanner, RetryButton, ScreenLoading } from '../src/ui';
import { isDeviceOnline, metricState } from '../src/utils';

// Một thẻ ao: đăng ký lắng nghe realtime pondsLatest/{id}
function PondCard({ pond, latest, now, onPress }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const q = query(
      ref(db, `alerts/${pond.id}`),
      orderByChild('ts'),
      limitToLast(50)
    );

    const unsubAlerts = onValue(q, (snap) => {
      let n = 0;

      snap.forEach((child) => {
        if (child.val() && child.val().read === false) {
          n += 1;
        }
      });

      setUnread(n);
    });

    return () => {
      unsubAlerts();
    };
  }, [pond.id]);

  const online = isDeviceOnline(latest, now);
  const fmt = (v, d = 1) =>
    typeof v === 'number' ? v.toFixed(d) : '--';

  const borderColor =
    unread > 0 ? colors.error : online ? colors.success : '#ccc';

  return (
    <TouchableOpacity
      style={[styles.card, { borderWidth: 2, borderColor }]}
      onPress={onPress}
    >
      <View style={styles.cardHead}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Text style={styles.cardName} numberOfLines={1}>
            {pond.name}
          </Text>

          {unread > 0 && (
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>
                {unread > 99 ? '99+' : unread}
              </Text>
            </View>
          )}
        </View>

        <Badge
          tone={online ? 'online' : 'offline'}
          label={online ? '● Online' : '○ Offline'}
        />
      </View>

      {!!pond.species && (
        <Text style={styles.muted}>
          {pond.species}
          {pond.location ? ` · ${pond.location}` : ''}
        </Text>
      )}

      {!!pond.photoUrl && (
        <Image
          source={{ uri: pond.photoUrl }}
          style={{
            width: '100%',
            height: 150,
            borderRadius: 10,
            marginTop: 12,
          }}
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
  const [searchText, setSearchText] = useState('');
  const [abnormalOnly, setAbnormalOnly] = useState(false);
  const [sortMode, setSortMode] = useState('name');
  const [pageSize, setPageSize] = useState(10);
  const [draftPageSize, setDraftPageSize] = useState('10');
  const [pageSizeError, setPageSizeError] = useState('');
  const [page, setPage] = useState(1);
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

  const isPondAbnormal = (pond) => {
    const latest = latestMap[pond.id] || pond.latest;
    const thresholds = pond.thresholds;

    if (!latest || !thresholds) return false;

    const metricKeys = ['temp', 'ph', 'do', 'turbidity'];

    return metricKeys.some((key) => {
      const state = metricState(key, latest[key], thresholds);
      return state === 'low' || state === 'high';
    });
  };

  const filteredPonds = (ponds || []).filter((pond) => {
    const keyword = searchText.trim().toLowerCase();

    const matchesSearch =
      !keyword ||
      [
        pond.name,
        pond.id,
        pond.location,
        pond.species,
      ].some((value) =>
        String(value || '').toLowerCase().includes(keyword)
      );

    const matchesAbnormal =
      !abnormalOnly || isPondAbnormal(pond);

    return matchesSearch && matchesAbnormal;
  });

  const sortedPonds = [...filteredPonds].sort((a, b) => {
    if (sortMode === 'online') {
      const aOnline = isDeviceOnline(latestMap[a.id] || a.latest, now);
      const bOnline = isDeviceOnline(latestMap[b.id] || b.latest, now);

      return Number(bOnline) - Number(aOnline);
    }

    if (sortMode === 'abnormal') {
      return Number(isPondAbnormal(b)) - Number(isPondAbnormal(a));
    }

    return String(a.name || '').localeCompare(
      String(b.name || ''),
      'vi'
    );
  });

  const totalPages = Math.max(1, Math.ceil(sortedPonds.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedPonds = sortedPonds.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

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
          data={paginatedPonds}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={
            <View>
              <Text style={styles.hello}>
                Xin chào, {user?.displayName || user?.email}
              </Text>

              {!!error && <ErrorBanner message={error} />}
              {!!error && <RetryButton onPress={load} />}

              <View style={styles.summaryBar}>
                <Text style={styles.summaryText}>
                  {ponds.filter((p) =>
                    isDeviceOnline(latestMap[p.id] || p.latest, now)
                  ).length} ao Online / tổng {ponds.length} ao
                </Text>

                <Text style={styles.summaryText}>
                  Hiển thị {sortedPonds.length} kết quả
                </Text>
              </View>

              <TextInput
                style={styles.searchInput}
                placeholder="Tìm theo tên ao, mã ao, vị trí, loài nuôi..."
                value={searchText}
                onChangeText={(value) => {
                  setSearchText(value);
                  setPage(1);
                }}
                clearButtonMode="while-editing"
              />

              <TouchableOpacity
                style={[
                  styles.filterButton,
                  abnormalOnly && styles.filterButtonActive,
                ]}
                onPress={() => {
                  setAbnormalOnly((old) => !old);
                  setPage(1);
                }}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    abnormalOnly && styles.filterButtonTextActive,
                  ]}
                >
                  {abnormalOnly
                    ? '✓ Đang lọc ao bất thường'
                    : '⚠ Chỉ xem ao bất thường'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.controlLabel}>Sắp xếp:</Text>

              <View style={styles.controlRow}>
                {[
                  { key: 'name', label: 'Tên ao' },
                  { key: 'online', label: 'Online trước' },
                  { key: 'abnormal', label: 'Bất thường trước' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.optionButton,
                      sortMode === item.key && styles.optionButtonActive,
                    ]}
                    onPress={() => {
                      setSortMode(item.key);
                      setPage(1);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        sortMode === item.key && styles.optionTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.controlLabel}>
                Số ao mỗi trang (1 - 1000):
              </Text>

              <View style={styles.pageSizeRow}>
                <TextInput
                  style={styles.pageSizeInput}
                  value={draftPageSize}
                  onChangeText={(value) => {
                    setDraftPageSize(value.replace(/[^0-9]/g, ''));
                    setPageSizeError('');
                  }}
                  keyboardType="number-pad"
                  placeholder="Nhập số ao"
                  maxLength={4}
                />

                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() => {
                    const size = Number(draftPageSize);

                    if (
                      !draftPageSize ||
                      !Number.isInteger(size) ||
                      size < 1 ||
                      size > 1000
                    ) {
                      setPageSizeError('Vui lòng nhập số từ 1 đến 1000.');
                      return;
                    }

                    setPageSize(size);
                    setPage(1);
                    setPageSizeError('');
                  }}
                >
                  <Text style={styles.applyButtonText}>Áp dụng</Text>
                </TouchableOpacity>
              </View>

              {!!pageSizeError && (
                <Text style={styles.pageSizeError}>
                  {pageSizeError}
                </Text>
              )}

              {ponds.length === 0 && (
                <EmptyState
                  title={'Chưa có ao nào. Bấm "＋ Thêm" để tạo ao đầu tiên.'}
                  hint="Mẹo: pondId phải trùng POND_ID trong firmware (vd pond1)."
                />
              )}

              {ponds.length > 0 && sortedPonds.length === 0 && (
                <Text style={styles.noResults}>
                  Không tìm thấy ao phù hợp.
                </Text>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <PondCard
              pond={item}
              latest={latestMap[item.id] || item.latest}
              now={now}
              onPress={() =>
                router.push({
                  pathname: '/pond/[id]',
                  params: { id: item.id, name: item.name },
                })
              }
            />
          )}
          ListFooterComponent={
            sortedPonds.length > 0 ? (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[
                    styles.pageButton,
                    currentPage <= 1 && styles.pageButtonDisabled,
                  ]}
                  disabled={currentPage <= 1}
                  onPress={() => setPage((old) => Math.max(1, old - 1))}
                >
                  <Text style={styles.pageButtonText}>‹ Trước</Text>
                </TouchableOpacity>

                <Text style={styles.pageInfo}>
                  Trang {currentPage}/{totalPages}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.pageButton,
                    currentPage >= totalPages && styles.pageButtonDisabled,
                  ]}
                  disabled={currentPage >= totalPages}
                  onPress={() =>
                    setPage((old) => Math.min(totalPages, old + 1))
                  }
                >
                  <Text style={styles.pageButtonText}>Sau ›</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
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
  searchInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d5e1e8',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 10,
  },
  filterButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d5e1e8',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  filterButtonActive: {
    backgroundColor: '#fff0ed',
    borderColor: '#c0392b',
  },
  filterButtonText: {
    color: '#334',
    fontWeight: '600',
    textAlign: 'center',
  },
  filterButtonTextActive: {
    color: '#c0392b',
  },
  controlLabel: {
    color: '#334',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 7,
  },
  controlRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  optionButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d5e1e8',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionButtonActive: {
    backgroundColor: '#0b6e99',
    borderColor: '#0b6e99',
  },
  optionText: {
    color: '#334',
    fontSize: 12,
    fontWeight: '600',
  },
  optionTextActive: {
    color: '#fff',
  },
  noResults: {
    color: '#778',
    textAlign: 'center',
    marginVertical: 20,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 18,
  },
  pageButton: {
    backgroundColor: '#0b6e99',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  pageButtonDisabled: {
    backgroundColor: '#aabac3',
  },
  pageButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  pageInfo: {
    color: '#334',
    fontWeight: '600',
  },
  pageSizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  pageSizeInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d5e1e8',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  applyButton: {
    backgroundColor: '#0b6e99',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  applyButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  pageSizeError: {
    color: '#c0392b',
    fontSize: 12,
    marginBottom: 10,
  },
});
