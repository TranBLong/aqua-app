import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Stack, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { api, subscribeNetworkRecovery } from '../../src/api';
import { Card, PrimaryButton, RetryButton, ScreenLoading, ErrorBanner } from '../../src/ui';
import { KeyboardAwareScrollView } from '../../src/components/KeyboardAwareScrollView';
import { Toast } from '../../src/components/Toast';
import { useAppStyles, useAppTheme } from '../../src/theme';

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

/** Màn chỉnh ngưỡng cảnh báo cho các chỉ số môi trường ao. */
export default function ThresholdsScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing } = useAppTheme();
  const { id, name } = useLocalSearchParams();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [toast, setToast] = useState(null);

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
      setToast({ type: 'success', message: 'Ngưỡng cảnh báo đã được cập nhật.' });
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
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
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
                  <Text style={[styles.label, { color: palette.primaryDark }]}>{f.label}</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: palette.surfaceAlt, color: palette.text }]}
                    value={form[f.key]}
                    onChangeText={(t) => setVal(f.key, t.replace(/[^0-9.]/g, ''))}
                    keyboardType="decimal-pad"
                    placeholder={f.hint}
                    placeholderTextColor={palette.muted}
                    accessibilityLabel={f.label}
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

              <TouchableOpacity
                style={styles.linkBtn}
                onPress={restoreDefaults}
                accessibilityRole="button"
                accessibilityLabel="Xóa ngưỡng để nhập lại"
              >
                <Text style={[styles.linkText, { color: palette.primary }]}>Xóa ngưỡng để nhập lại</Text>
              </TouchableOpacity>
            </Card>

            <Text style={[styles.note, { color: palette.muted }]}>
              Ngưỡng được lưu trên server và gửi tới ESP32. Hãy nhập đủ 8 giá trị phù hợp với loại thủy sản nuôi. Thiết bị cảnh báo khi chỉ số thấp hơn mức tối thiểu hoặc cao hơn mức tối đa.
            </Text>
          </>
        )}
      </KeyboardAwareScrollView>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </View>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  screen: { flex: 1 },
  field: { marginBottom: spacing.md },
  label: { fontWeight: '600', marginBottom: spacing.xs },
  input: {
    minHeight: layout.controlHeight,
    borderWidth: layout.borderWidth,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.body,
  },
  linkBtn: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm },
  linkText: { fontWeight: '600' },
  note: {
    fontSize: typography.caption + 1,
    marginTop: spacing.lg,
    lineHeight: typography.bodyLineHeight,
    textAlign: 'center',
  },
});
