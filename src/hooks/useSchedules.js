import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api, subscribeNetworkRecovery } from '../api';
import { ALL_WEEK_DAYS, MAX_SCHEDULES, TIME_REGEX } from '../constants';

/**
 * CRUD lịch cho ăn + cho ăn ngay của một ao.
 * pondId: id ao.
 */
export function useSchedules(pondId) {
  const [schedules, setSchedules] = useState(null);
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [feeding, setFeeding] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formTime, setFormTime] = useState('');
  const [formDays, setFormDays] = useState(ALL_WEEK_DAYS);
  const [formLabel, setFormLabel] = useState('');
  const [formEnabled, setFormEnabled] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadSchedules = useCallback(async () => {
    try {
      const data = await api(`/ponds/${pondId}/schedules`);
      const list = Array.isArray(data) ? [...data] : [];
      list.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      setSchedules(list);
    } catch (e) {
      setError(e.message);
      setSchedules((old) => old || []);
    }
  }, [pondId]);

  const loadLogs = useCallback(async () => {
    try {
      const data = await api(`/ponds/${pondId}/feeding-logs?limit=30`);
      setLogs(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(`Không tải được lịch sử cho ăn: ${e.message}`);
      setLogs((old) => old || []);
    }
  }, [pondId]);

  const loadAll = useCallback(async () => {
    setError('');
    await Promise.all([loadSchedules(), loadLogs()]);
  }, [loadSchedules, loadLogs]);

  useFocusEffect(useCallback(() => { loadAll(); }, [loadAll]));

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(loadAll);
    return unsubscribe;
  }, [loadAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const openAdd = () => {
    if ((schedules || []).length >= MAX_SCHEDULES) {
      Alert.alert('Đã đủ lịch', `Mỗi ao tối đa ${MAX_SCHEDULES} lịch cho ăn.`);
      return;
    }
    setEditing(null);
    setFormTime('');
    setFormDays(ALL_WEEK_DAYS);
    setFormLabel('');
    setFormEnabled(true);
    setFormError('');
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormTime(item.time || '');
    setFormDays(Array.isArray(item.days) && item.days.length ? [...item.days] : ALL_WEEK_DAYS);
    setFormLabel(item.label || '');
    setFormEnabled(item.enabled !== false);
    setFormError('');
    setModalVisible(true);
  };

  const toggleDay = (day) => {
    setFormDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length <= 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const saveForm = async () => {
    if (!TIME_REGEX.test(formTime)) {
      setFormError('Giờ phải dạng HH:mm (00:00 – 23:59).');
      return;
    }
    if (formDays.length < 1) {
      setFormError('Chọn ít nhất một ngày.');
      return;
    }
    if (formLabel.length > 60) {
      setFormError('Nhãn tối đa 60 ký tự.');
      return;
    }
    setSaving(true);
    setFormError('');
    const body = {
      time: formTime,
      days: formDays,
      enabled: formEnabled,
      label: formLabel.trim() || undefined,
    };
    try {
      if (editing) {
        await api(`/ponds/${pondId}/schedules/${editing.id}`, { method: 'PUT', body });
      } else {
        await api(`/ponds/${pondId}/schedules`, { method: 'POST', body });
      }
      setModalVisible(false);
      await loadSchedules();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (item, value) => {
    setSchedules((prev) => (prev || []).map((s) => (s.id === item.id ? { ...s, enabled: value } : s)));
    try {
      await api(`/ponds/${pondId}/schedules/${item.id}`, {
        method: 'PUT',
        body: { enabled: value },
      });
    } catch (e) {
      setSchedules((prev) => (prev || []).map((s) => (s.id === item.id ? { ...s, enabled: !value } : s)));
      Alert.alert('Lỗi', e.message);
    }
  };

  const confirmDelete = (item) => {
    Alert.alert(
      'Xóa lịch',
      `Xóa lịch ${item.time}${item.label ? ` (${item.label})` : ''}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await api(`/ponds/${pondId}/schedules/${item.id}`, { method: 'DELETE' });
              setSchedules((prev) => (prev || []).filter((s) => s.id !== item.id));
            } catch (e) {
              Alert.alert('Không xóa được', e.message);
            }
          },
        },
      ]
    );
  };

  const feedNow = async () => {
    setFeeding(true);
    try {
      await api(`/ponds/${pondId}/control`, {
        method: 'POST',
        body: { device: 'feeder', state: true },
      });
      // Đợi backend ghi lịch sử rồi tải lại
      setTimeout(() => {
        loadLogs();
      }, 2000);
    } catch (e) {
      const msg = e.message && (e.message.includes('409') || /offline/i.test(e.message))
        ? 'Thiết bị đang offline'
        : e.message;
      Alert.alert('Không cho ăn được', msg);
    } finally {
      setFeeding(false);
    }
  };

  return {
    schedules,
    logs,
    error,
    refreshing,
    feeding,
    modalVisible,
    setModalVisible,
    editing,
    formTime,
    setFormTime,
    formDays,
    formLabel,
    setFormLabel,
    formEnabled,
    setFormEnabled,
    formError,
    saving,
    canAdd: (schedules || []).length < MAX_SCHEDULES,
    onRefresh,
    openAdd,
    openEdit,
    toggleDay,
    saveForm,
    toggleEnabled,
    confirmDelete,
    feedNow,
  };
}
