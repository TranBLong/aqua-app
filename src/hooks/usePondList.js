import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { onValue, ref } from 'firebase/database';
import { api, subscribeNetworkRecovery } from '../api';
import { db } from '../firebase';
import { isDeviceOnline, metricState } from '../utils';

/** Quản lý tải, lọc, sắp xếp và phân trang danh sách ao. */
export function usePondList(user) {
  const [ponds, setPonds] = useState(null);
  const [latestMap, setLatestMap] = useState({});
  const [now, setNow] = useState(Date.now());
  const [searchText, setSearchText] = useState('');
  const [abnormalOnly, setAbnormalOnly] = useState(false);
  const [connectionFilter, setConnectionFilter] = useState('all');
  const [sortMode, setSortMode] = useState('name');
  const [pageSize, setPageSize] = useState(10);
  const [pageSizeDraft, setPageSizeDraft] = useState('10');
  const [pageSizeError, setPageSizeError] = useState('');
  const [page, setPage] = useState(1);
  const [pageDraft, setPageDraft] = useState('1');
  const [pageError, setPageError] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setPonds(await api('/ponds'));
    } catch (loadError) {
      setError(loadError.message);
      setPonds((current) => current || []);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    if (user) load();
  }, [user, load]));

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
    setLatestMap(Object.fromEntries(ponds.map((pond) => [pond.id, pond.latest])));
    const unsubscribers = ponds.map((pond) => onValue(
      ref(db, `pondsLatest/${pond.id}`),
      (snapshot) => setLatestMap((current) => ({ ...current, [pond.id]: snapshot.val() }))
    ));
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [ponds]);

  const isPondAbnormal = useCallback((pond) => {
    const latest = latestMap[pond.id] || pond.latest;
    if (!latest || !pond.thresholds) return false;
    return ['temp', 'ph', 'do', 'turbidity'].some((key) => {
      const state = metricState(key, latest[key], pond.thresholds);
      return state === 'low' || state === 'high';
    });
  }, [latestMap]);

  const sortedPonds = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    const filtered = (ponds || []).filter((pond) => {
      const matchesSearch = !keyword || [
        pond.name, pond.id, pond.location, pond.species,
      ].some((value) => String(value || '').toLowerCase().includes(keyword));
      const latest = latestMap[pond.id] || pond.latest;
      const online = isDeviceOnline(latest, now);
      const matchesConnection = connectionFilter === 'all'
        || (connectionFilter === 'online' && online)
        || (connectionFilter === 'offline' && !online);

      return matchesSearch
        && matchesConnection
        && (!abnormalOnly || isPondAbnormal(pond));
    });

    return filtered.sort((a, b) => {
      if (sortMode === 'online') {
        return Number(isDeviceOnline(latestMap[b.id] || b.latest, now))
          - Number(isDeviceOnline(latestMap[a.id] || a.latest, now));
      }
      if (sortMode === 'abnormal') return Number(isPondAbnormal(b)) - Number(isPondAbnormal(a));
      return String(a.name || '').localeCompare(String(b.name || ''), 'vi');
    });
  }, [
    ponds,
    searchText,
    abnormalOnly,
    connectionFilter,
    sortMode,
    latestMap,
    now,
    isPondAbnormal,
  ]);

  const totalPages = Math.max(1, Math.ceil(sortedPonds.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = sortedPonds.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const onlineCount = (ponds || []).filter((pond) =>
    isDeviceOnline(latestMap[pond.id] || pond.latest, now)
  ).length;
  const offlineCount = (ponds || []).length - onlineCount;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const updateSearch = (value) => {
    setSearchText(value);
    setPage(1);
  };

  const toggleAbnormal = () => {
    setAbnormalOnly((current) => !current);
    setPage(1);
  };

  const updateConnectionFilter = (value) => {
    setConnectionFilter(value);
    setPage(1);
    setPageDraft('1');
    setPageError('');
  };

  const applyPageSize = () => {
    const size = Number(pageSizeDraft);
    if (!pageSizeDraft || !Number.isInteger(size) || size < 1 || size > 1000) {
      setPageSizeError('Vui lòng nhập số từ 1 đến 1000.');
      return;
    }
    setPageSize(size);
    setPage(1);
    setPageSizeError('');
  };

  const jumpToPage = () => {
    const target = Number(pageDraft);

    if (
      !pageDraft
      || !Number.isInteger(target)
      || target < 1
      || target > totalPages
    ) {
      setPageError(`Vui lòng nhập trang từ 1 đến ${totalPages}.`);
      return;
    }

    setPage(target);
    setPageError('');
  };

  return {
    ponds,
    latestMap,
    now,
    error,
    refreshing,
    searchText,
    abnormalOnly,
    connectionFilter,
    sortMode,
    pageSizeDraft,
    pageSizeError,
    pageDraft,
    pageError,
    pageItems,
    sortedPonds,
    currentPage,
    totalPages,
    onlineCount,
    offlineCount,
    load,
    onRefresh,
    updateSearch,
    toggleAbnormal,
    updateConnectionFilter,
    setSortMode: (value) => { setSortMode(value); setPage(1); },
    setPageSizeDraft: (value) => {
      setPageSizeDraft(value.replace(/[^0-9]/g, ''));
      setPageSizeError('');
    },
    applyPageSize,
    setPageDraft: (value) => {
      setPageDraft(value.replace(/[^0-9]/g, ''));
      setPageError('');
    },
    jumpToPage,
    previousPage: () => setPage((current) => Math.max(1, current - 1)),
    nextPage: () => setPage((current) => Math.min(totalPages, current + 1)),
  };
}
