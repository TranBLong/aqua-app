import { useCallback, useEffect, useRef, useState } from 'react';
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

  // Thời điểm gần nhất nhận được dữ liệu cảm biến.
  const [lastUpdateAt, setLastUpdateAt] = useState(null);

  // Lưu các lệnh đang chờ ESP32 phản hồi.
  const pendingRef = useRef({});
  const [pendingCommands, setPendingCommands] = useState({});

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

  // Xác nhận lệnh khi dữ liệu realtime phản ánh trạng thái mong muốn.
  useEffect(() => {
    Object.entries(pendingRef.current).forEach(([key, pending]) => {
      let actualValue;

      if (key === 'mode') {
        actualValue = (displayLatest.mode || 'auto') === 'auto'
          ? 'auto'
          : 'manual';
      } else {
        actualValue = !!displayLatest[key];
      }

      // Chỉ xác nhận khi trạng thái thực tế đã thay đổi đúng mục tiêu.
      if (
        actualValue === pending.target &&
        actualValue !== pending.previous
      ) {
        clearTimeout(pending.timer);

        delete pendingRef.current[key];

        setPendingCommands((old) => {
          const next = { ...old };
          delete next[key];
          return next;
        });

        setBusyKey((old) => (old === key ? null : old));
      }
    });
  }, [displayLatest]);

  /** Gửi lệnh thiết bị. Ưu tiên MQTT, feeder và lỗi MQTT thì gọi REST. */
  const sendCommand = async (key, body) => {
    // Chặn gửi liên tiếp cùng thiết bị.
    if (pendingRef.current[key]) return;

    if (!online) {
      return Alert.alert(
        'Thiết bị offline',
        'Chạy Wokwi và đợi thiết bị online rồi thử lại.'
      );
    }

    const previous = key === 'mode'
      ? (displayLatest.mode || 'auto')
      : !!displayLatest[key];

    const target = key === 'mode'
      ? body.mode
      : !!body.state;

    // Không gửi nếu trạng thái đã đúng.
    if (previous === target) return;

    setBusyKey(key);

    setPendingCommands((old) => ({
      ...old,
      [key]: true,
    }));

    // Chờ tối đa 5 giây để nhận trạng thái mới từ ESP32.
    const timer = setTimeout(() => {
      delete pendingRef.current[key];

      setPendingCommands((old) => {
        const next = { ...old };
        delete next[key];
        return next;
      });

      setBusyKey((old) => (old === key ? null : old));

      Alert.alert(
        'Thiết bị chưa phản hồi',
        'Thiết bị chưa phản hồi sau 5 giây. Công tắc đã trở về trạng thái thực tế.'
      );
    }, 5000);

    pendingRef.current[key] = {
      previous,
      target,
      timer,
    };

    try {
      // Ưu tiên MQTT, giữ nguyên REST fallback.
      if (key !== 'feeder' && mqttConnected) {
        const command = key === 'mode'
          ? `mode:${body.mode}`
          : `${key}:${body.state ? 1 : 0}`;

        try {
          mqttPublish(command);
          return;
        } catch (mqttError) {
          console.warn(
            '[MQTT] Publish thất bại, chuyển sang REST:',
            mqttError.message
          );
        }
      }

      await api(`/ponds/${pondId}/control`, {
        method: 'POST',
        body,
      });
    } catch (e) {
      clearTimeout(timer);

      delete pendingRef.current[key];

      setPendingCommands((old) => {
        const next = { ...old };
        delete next[key];
        return next;
      });

      setBusyKey((old) => (old === key ? null : old));

      Alert.alert('Không gửi được lệnh', e.message);
    }
  };

  useEffect(() => {
    return () => {
      Object.values(pendingRef.current).forEach((pending) => {
        clearTimeout(pending.timer);
      });

      pendingRef.current = {};
    };
  }, [pondId]);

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
    pendingCommands,
    lastUpdateAt,
    now,
    online,
    isAuto,
    loadHistory,
    sendCommand,
  };
}
