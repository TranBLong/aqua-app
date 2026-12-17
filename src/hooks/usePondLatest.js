import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { onValue, orderByChild, limitToLast, query, ref } from 'firebase/database';
import { api, subscribeNetworkRecovery } from '../api';
import { db } from '../firebase';
import { isDeviceOnline } from '../utils';
import { useMqtt } from './useMqtt';

/**
 * Dữ liệu realtime + lệnh điều khiển của một ao.
 * pondId: id ao. initialName: tên truyền từ màn trước.
 */
export function usePondLatest(pondId, initialName) {
  const {
    connected: mqttConnected,
    latest: mqttLatest,
    status: mqttStatus,
    publish: mqttPublish,
  } = useMqtt(pondId);

  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pondName, setPondName] = useState(initialName || 'Chi tiết ao');
  const [thresholds, setThresholds] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [busyKey, setBusyKey] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const loadPond = useCallback(async () => {
    try {
      const data = await api(`/ponds/${pondId}`);
      if (data?.name) setPondName(data.name);
    } catch (_) {
      // Giữ tên hiện tại nếu không tải lại được dữ liệu ao.
    }
  }, [pondId]);

  useFocusEffect(useCallback(() => { loadPond(); }, [loadPond]));

  useEffect(() => {
    api(`/ponds/${pondId}/thresholds`)
      .then(setThresholds)
      .catch(() => setThresholds(null));
  }, [pondId]);

  useEffect(() => {
    const unsub = onValue(ref(db, `pondsLatest/${pondId}`), (snap) => setLatest(snap.val()));
    return unsub;
  }, [pondId]);

  useEffect(() => {
    const q = query(ref(db, `alerts/${pondId}`), orderByChild('ts'), limitToLast(50));
    const unsub = onValue(q, (snap) => {
      let n = 0;
      snap.forEach((child) => {
        if (child.val() && child.val().read === false) n += 1;
      });
      setUnreadCount(n);
    });
    return unsub;
  }, [pondId]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api(`/ponds/${pondId}/history?interval=raw&limit=100`);
      setHistory(res.data);
      setHistoryError('');
    } catch (e) {
      setHistory([]);
      setHistoryError(e.message);
    }
  }, [pondId]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(() => {
      loadPond();
      loadHistory();
    });

    return unsubscribe;
  }, [loadPond, loadHistory]);

  const displayLatest = { ...(latest || {}), ...(mqttLatest || {}) };
  const online = isDeviceOnline(latest, now) || mqttStatus.device === 'online';
  const isAuto = (displayLatest.mode || 'auto') === 'auto';

  /** Gửi lệnh thiết bị. Ưu tiên MQTT, feeder và lỗi MQTT thì gọi REST. */
  const sendCommand = async (key, body) => {
    if (!online) {
      return Alert.alert(
        'Thiết bị offline',
        'Chạy Wokwi và đợi thiết bị online rồi thử lại.'
      );
    }
    setBusyKey(key);
    try {
      if (key !== 'feeder' && mqttConnected) {
        const command = key === 'mode'
          ? `mode:${body.mode}`
          : `${key}:${body.state ? 1 : 0}`;
        try {
          mqttPublish(command);
          return;
        } catch (mqttError) {
          console.warn('[MQTT] Publish thất bại, chuyển sang REST:', mqttError.message);
        }
      }
      await api(`/ponds/${pondId}/control`, { method: 'POST', body });
    } catch (e) {
      Alert.alert('Không gửi được lệnh', e.message);
    } finally {
      setBusyKey(null);
    }
  };

  return {
    mqttConnected,
    mqttStatus,
    latest,
    displayLatest,
    history,
    historyError,
    unreadCount,
    pondName,
    thresholds,
    busyKey,
    online,
    isAuto,
    loadHistory,
    sendCommand,
  };
}
