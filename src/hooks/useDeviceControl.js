import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';

/**
 * Gửi lệnh qua REST và chờ trạng thái thiết bị xác nhận qua dữ liệu realtime.
 * @param {{ pondId: string, online: boolean, displayLatest: object }} options
 */
export function useDeviceControl({ pondId, online, displayLatest }) {
  const pendingRef = useRef({});
  const toastTimer = useRef(null);
  const [pendingCommands, setPendingCommands] = useState({});
  const [busyKey, setBusyKey] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ type, message });
    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 3500);
  }, []);

  const clearPending = useCallback((key) => {
    const pending = pendingRef.current[key];
    if (pending) clearTimeout(pending.timer);
    delete pendingRef.current[key];

    setPendingCommands((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setBusyKey((current) => (current === key ? null : current));
  }, []);

  useEffect(() => {
    Object.entries(pendingRef.current).forEach(([key, pending]) => {
      const actualValue = key === 'mode'
        ? (displayLatest.mode || 'auto')
        : !!displayLatest[key];

      if (actualValue === pending.target && actualValue !== pending.previous) {
        clearPending(key);
        showToast('success', 'Thiết bị đã xác nhận lệnh.');
      }
    });
  }, [displayLatest, clearPending, showToast]);

  const sendCommand = useCallback(async (key, body) => {
    if (pendingRef.current[key]) return;

    if (!online) {
      showToast('warning', 'Thiết bị đang offline.');
      return;
    }

    const previous = key === 'mode'
      ? (displayLatest.mode || 'auto')
      : !!displayLatest[key];
    const target = key === 'mode' ? body.mode : !!body.state;
    if (previous === target) return;

    setBusyKey(key);
    setPendingCommands((current) => ({ ...current, [key]: true }));

    const timer = setTimeout(() => {
      clearPending(key);
      showToast('warning', 'Thiết bị chưa phản hồi sau 5 giây.');
    }, 5000);
    pendingRef.current[key] = { previous, target, timer };

    try {
      await api(`/ponds/${pondId}/control`, { method: 'POST', body });
    } catch (error) {
      clearPending(key);
      showToast('error', error.message);
    }
  }, [clearPending, displayLatest, online, pondId, showToast]);

  useEffect(() => () => {
    Object.values(pendingRef.current).forEach(({ timer }) => clearTimeout(timer));
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, [pondId]);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = null;
    setToast(null);
  }, []);

  return { busyKey, pendingCommands, sendCommand, toast, dismissToast };
}
