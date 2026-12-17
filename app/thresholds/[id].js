import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Stack, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { api, subscribeNetworkRecovery } from '../../src/api';
import { Card, PrimaryButton, RetryButton, ScreenLoading, ErrorBanner } from '../../src/ui';

const FIELDS = [
  { key: 'tempMin', label: 'Nhiệt độ tối thiểu (°C)', hint: '0 – 50' },
  { key: 'tempMax', label: 'Nhiệt độ tối đa (°C)', hint: '0 – 50' },
  { key: 'phMin', label: 'pH tối thiểu', hint: '0 – 14' },
  { key: 'phMax', label: 'pH tối đa', hint: '0 – 14' },
  { key: 'doMin', label: 'Oxy tối thiểu (mg/L)', hint: '0 – 20' },
  { key: 'doMax', label: 'Oxy tối đa (mg/L)', hint: '0 – 20' },
  { key: 'turbidityMin', label: 'Độ đục tối thiểu (%)', hint: '0 – 100' },
  { key: 'turbidityMax', label: 'Độ đục tối đa (%)', hint: '0 – 100' },
];

export default function ThresholdsScreen() {
  const { id, name } = useLocalSearchParams();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const data = await api(`/ponds/${id}/thresholds`);
      setForm(Object.fromEntries(
        FIELDS.map((f) => [f.key, data[f.key] == null ? '' : String(data[f.key])])
      ));
    } catch (e) {
      setError(e.message);
      setForm(Object.fromEntries(FIELDS.map((f) => [f.key, ''])));
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(load);
    return unsubscribe;
  }, [load]);

  const setVal = (key, text) => {
    setForm((f) => ({ ...f, [key]: text }));
    setFieldError('');
  };

  const validate = () => {
    const values = Object.fromEntries(
      FIELDS.map((f) => [f.key, Number(form[f.key])])
    );

    const keys = FIELDS.map((f) => f.key);

    if (keys.some((key) => form[key].trim() === '' || !Number.isFinite(values[key]))) {
      return 'Vui lòng nhập đủ 8 giá trị số hợp lệ.';
    }

    const { tempMin, tempMax, phMin, phMax, doMin, doMax, turbidityMin, turbidityMax } = values;

    if (tempMin < 0 || tempMax > 50 || tempMin > 50 || tempMax < 0) {
      return 'Nhiệt độ phải nằm trong khoảng 0–50 °C.';
    }
    if (tempMin >= tempMax) {
      return 'Nhiệt độ tối thiểu phải nhỏ hơn tối đa.';
    }

    if (phMin < 0 || phMax > 14 || phMin > 14 || phMax < 0) {
      return 'pH phải nằm trong khoảng 0–14.';
    }
    if (phMin >= phMax) {
      return 'pH tối thiểu phải nhỏ hơn tối đa.';
    }

    if (doMin < 0 || doMax > 20 || doMin > 20 || doMax < 0) {
      return 'Oxy phải nằm trong khoảng 0–20 mg/L.';
    }
    if (doMin >= doMax) {
      return 'Oxy tối thiểu phải nhỏ hơn tối đa.';
    }

    if (
      turbidityMin < 0 || turbidityMax > 100 ||
      turbidityMin > 100 || turbidityMax < 0
    ) {
      return 'Độ đục phải nằm trong khoảng 0–100%.';
    }
    if (turbidityMin >= turbidityMax) {
      return 'Độ đục tối thiểu phải nhỏ hơn tối đa.';
    }

    return null;
  };

  const save = async () => {
    const err = validate();
    if (err) {
      setFieldError(err);
      return;
    }
    setSaving(true);
    setFieldError('');
    try {
      await api(`/ponds/${id}/thresholds`, {
        method: 'PUT',
        body: Object.fromEntries(FIELDS.map((f) => [f.key, Number(form[f.key])])),
      });
      Alert.alert('Đã lưu', 'Ngưỡng cảnh báo đã được cập nhật.');
    } catch (e) {
      setFieldError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const restoreDefaults = () => {
    setForm(Object.fromEntries(FIELDS.map((f) => [f.key, ''])));
    setFieldError('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: name ? `Ngưỡng · ${name}` : 'Ngưỡng cảnh báo' }} />

      {form === null ? (
        <ScreenLoading label="Đang tải ngưỡng cảnh báo…" />
      ) : (
        <>
          <ErrorBanner message={error} />
          {!!error && <RetryButton onPress={load} />}

          <Card>
            {FIELDS.map((f) => (
              <View key={f.key} style={styles.field}>
                <Text style={styles.label}>{f.label}</Text>
                <TextInput
                  style={styles.input}
                  value={form[f.key]}
                  onChangeText={(t) => setVal(f.key, t.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder={f.hint}
                  placeholderTextColor="#99a"
                />
              </View>
            ))}

            <ErrorBanner message={fieldError || validate()} />
            <PrimaryButton
              title="Lưu ngưỡng"
              busy={saving}
              disabled={form === null || !!validate()}
              onPress={save}
            />

            <TouchableOpacity style={styles.linkBtn} onPress={restoreDefaults}>
              <Text style={styles.linkText}>Xóa ngưỡng để nhập lại</Text>
            </TouchableOpacity>
          </Card>

          <Text style={styles.note}>
            Ngưỡng được lưu trên server và gửi tới ESP32. Hãy nhập đủ 8 giá trị phù hợp với loại thủy sản nuôi. Thiết bị cảnh báo khi chỉ số thấp hơn mức tối thiểu hoặc cao hơn mức tối đa.
          </Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f8fb' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  field: { marginBottom: 14 },
  label: { fontWeight: '600', color: '#0b3d5c', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cde0ea',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#223',
    backgroundColor: '#fafcfe',
  },
  btn: {
    backgroundColor: '#0b6e99',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  linkBtn: { alignItems: 'center', paddingVertical: 14 },
  linkText: { color: '#0b6e99', fontWeight: '600' },
  note: {
    color: '#778',
    fontSize: 13,
    marginTop: 16,
    lineHeight: 20,
    textAlign: 'center',
  },
  error: { color: '#c0392b', marginBottom: 10, textAlign: 'center' },
});
