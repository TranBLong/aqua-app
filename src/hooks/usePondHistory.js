import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { api, subscribeNetworkRecovery } from '../api';
import { API_URL } from '../config';
import { auth } from '../firebase';
import { HISTORY_PRESETS } from '../constants';
import { useAppTheme } from '../theme';
import { defaultHistoryInterval, formatTs } from '../utils';

/**
 * Tải, lọc và xuất CSV lịch sử cảm biến của một ao.
 * pondId: id ao.
 */
export function usePondHistory(pondId) {
  const { colors, typography } = useAppTheme();
  const [range, setRange] = useState('24h');
  const [intervalKey, setIntervalKey] = useState('raw');
  const [metric, setMetric] = useState('temp');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const rangeMs = HISTORY_PRESETS.find((p) => p.key === range)?.ms || HISTORY_PRESETS[0].ms;

  const load = useCallback(async (rangeKey, nextInterval) => {
    setError('');
    setData(null);
    const to = Date.now();
    const from = to - (HISTORY_PRESETS.find((p) => p.key === rangeKey)?.ms || HISTORY_PRESETS[0].ms);
    try {
      const res = await api(
        `/ponds/${pondId}/history?from=${from}&to=${to}&interval=${nextInterval}&limit=2000`
      );
      setData(res.data || []);
    } catch (e) {
      setError(e.message);
      setData([]);
    }
  }, [pondId]);

  const onSelectRange = (key) => {
    const iv = defaultHistoryInterval(key);
    setRange(key);
    setIntervalKey(iv);
    load(key, iv);
  };

  const onSelectInterval = (key) => {
    setIntervalKey(key);
    load(range, key);
  };

  useEffect(() => {
    load('24h', 'raw');
  }, [load]);

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(() => {
      load(range, intervalKey);
    });

    return unsubscribe;
  }, [load, range, intervalKey]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load(range, intervalKey);
    setRefreshing(false);
  };

  const chartData = useMemo(() => {
    if (!data) return [];
    return data
      .filter((row) => typeof row[metric] === 'number')
      .map((row) => ({ value: row[metric], label: formatTs(row.ts, range) }));
  }, [data, metric, range]);

  const stats = useMemo(() => {
    const vals = chartData.map((d) => d.value);
    if (!vals.length) return { min: null, avg: null, max: null };
    return {
      min: Math.min(...vals),
      avg: vals.reduce((a, b) => a + b, 0) / vals.length,
      max: Math.max(...vals),
    };
  }, [chartData]);

  const tableRows = useMemo(() => (data ? data.slice(-200).reverse() : []), [data]);

  const labeledChart = useMemo(() => {
    if (chartData.length === 0) return [];
    const step = Math.max(1, Math.floor(chartData.length / 5));
    return chartData.map((point, index) => ({
      ...point,
      label: index % step === 0 || index === chartData.length - 1 ? point.label : '',
      labelTextStyle: { color: colors.muted, fontSize: typography.caption },
    }));
  }, [chartData, colors.muted, typography.caption]);

  /** Tải CSV đã xác thực và mở hộp chia sẻ hệ thống. */
  const exportCsv = async () => {
    setExporting(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Bạn chưa đăng nhập');
      const token = await user.getIdToken();
      const to = Date.now();
      const from = to - rangeMs;
      const url = `${API_URL}/ponds/${pondId}/history/export?from=${from}&to=${to}`;
      const fileUri = `${FileSystem.cacheDirectory}aqua-history-${pondId}-${Date.now()}.csv`;
      const result = await FileSystem.downloadAsync(url, fileUri, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (result.status !== 200) {
        throw new Error(`Xuất CSV thất bại (HTTP ${result.status})`);
      }
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Thành công', `Đã lưu file:\n${result.uri}`);
        return;
      }
      await Sharing.shareAsync(result.uri, {
        mimeType: 'text/csv',
        dialogTitle: 'Xuất lịch sử cảm biến',
        UTI: 'public.comma-separated-values-text',
      });
    } catch (e) {
      Alert.alert('Không xuất được CSV', e.message || 'Lỗi không xác định');
    } finally {
      setExporting(false);
    }
  };

  return {
    range,
    intervalKey,
    metric,
    setMetric,
    data,
    error,
    refreshing,
    exporting,
    chartData,
    labeledChart,
    stats,
    tableRows,
    onSelectRange,
    onSelectInterval,
    onRefresh,
    exportCsv,
  };
}
