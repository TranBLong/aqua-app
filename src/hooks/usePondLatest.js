import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { onValue, orderByChild, limitToLast, query, ref } from 'firebase/database';
import { api, subscribeNetworkRecovery } from '../api';
import { db } from '../firebase';
import { isDeviceOnline } from '../utils';
import { useDeviceControl } from './useDeviceControl';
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
  } = useMqtt(pondId);

  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pondName, setPondName] = useState(initialName || 'Chi tiết ao');
  const [thresholds, setThresholds] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [now, setNow] = useState(Date.now());

  // Thời điểm gần nhất nhận được dữ liệu cảm biến.
  const [lastUpdateAt, setLastUpdateAt] = useState(null);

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

  useFocusEffect(useCallback(() => {
    let active = true;

    api(`/ponds/${pondId}/thresholds`)
      .then((data) => {
        if (active) setThresholds(data);
      })
      .catch(() => {
        if (active) setThresholds(null);
      });

    return () => {
      active = false;
    };
  }, [pondId]));

  useEffect(() => {
    const unsub = onValue(
      ref(db, `pondsLatest/${pondId}`),
      (snap) => {
        const data = snap.val();

        setLatest(data);

        if (data) {
          setLastUpdateAt(Date.now());
        }
      }
    );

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

  useEffect(() => {
    if (mqttLatest) {
      setLastUpdateAt(Date.now());
    }
  }, [mqttLatest]);

  const displayLatest = { ...(latest || {}), ...(mqttLatest || {}) };
  const online = isDeviceOnline(latest, now) || mqttStatus.device === 'online';
  const isAuto = (displayLatest.mode || 'auto') === 'auto';
  const deviceControl = useDeviceControl({ pondId, online, displayLatest });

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
    busyKey: deviceControl.busyKey,
    pendingCommands: deviceControl.pendingCommands,
    toast: deviceControl.toast,
    dismissToast: deviceControl.dismissToast,
    lastUpdateAt,
    now,
    online,
    isAuto,
    loadHistory,
    sendCommand: deviceControl.sendCommand,
  };
}
