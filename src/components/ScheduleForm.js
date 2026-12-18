import React from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, ScrollView,
  StyleSheet, Switch, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useAppStyles, useAppTheme } from '../theme';
import { TIME_REGEX, DAY_LABELS } from '../constants';
import { formatTimeInput } from '../utils';

/**
 * Modal thêm/sửa lịch. form: state từ useSchedules.
 */
export function ScheduleForm({
  visible, editing, formTime, setFormTime, formDays, toggleDay,
  formLabel, setFormLabel, formEnabled, setFormEnabled,
  formError, saving, onClose, onSave,
}) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  const timeError = formTime && !TIME_REGEX.test(formTime)
    ? 'Giờ phải đúng định dạng HH:mm (00:00–23:59).'
    : '';

  const daysError = formDays.length === 0
    ? 'Chọn ít nhất một ngày.'
    : '';

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoiding}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.modalBox}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.modalTitle}>{editing ? 'Sửa lịch' : 'Thêm lịch cho ăn'}</Text>
            <Text style={styles.fieldLabel}>Giờ (HH:mm)</Text>
            <TextInput
              style={styles.input}
              value={formTime}
              onChangeText={(text) => setFormTime(formatTimeInput(text))}
              placeholder="08:30"
              placeholderTextColor={palette.muted}
              keyboardType="number-pad"
              maxLength={5}
            />
            {!!timeError && <Text style={styles.error}>{timeError}</Text>}
            <Text style={styles.fieldLabel}>Ngày trong tuần</Text>
            <View style={styles.daysRow}>
              {DAY_LABELS.map((label, day) => {
                const active = formDays.includes(day);
                return (
                  <TouchableOpacity
                    key={day}
                    style={[styles.dayChip, active && styles.dayChipOn]}
                    onPress={() => toggleDay(day)}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.dayChipText, active && styles.dayChipTextOn]}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!daysError && <Text style={styles.error}>{daysError}</Text>}
            <Text style={styles.fieldLabel}>Nhãn (tùy chọn)</Text>
            <TextInput
              style={styles.input}
              value={formLabel}
              onChangeText={setFormLabel}
              placeholder="VD: Cho ăn sáng"
              placeholderTextColor={palette.muted}
              maxLength={60}
            />
            <View style={styles.switchRow}>
              <Text style={styles.fieldLabel}>Bật lịch</Text>
              <Switch
                value={formEnabled}
                onValueChange={setFormEnabled}
                trackColor={{ false: palette.border, true: palette.success }}
                thumbColor={palette.surface}
                accessibilityLabel="Bật lịch"
                accessibilityRole="switch"
              />
            </View>
            {!!formError && <Text style={styles.error}>{formError}</Text>}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Hủy"
              >
                <Text style={styles.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  (saving || !!timeError || !!daysError) && { opacity: 0.6 },
                ]}
                onPress={onSave}
                disabled={saving || !!timeError || !!daysError}
                accessibilityRole="button"
                accessibilityLabel={saving ? 'Đang lưu lịch' : 'Lưu lịch'}
                accessibilityState={{ disabled: saving || !!timeError || !!daysError, busy: !!saving }}
              >
                <Text style={styles.saveText}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  dayChip: { minHeight: layout.touchTarget, minWidth: layout.touchTarget, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  dayChipOn: { backgroundColor: colors.primary },
  dayChipText: { fontSize: typography.caption, fontWeight: '600', color: colors.primaryDark },
  dayChipTextOn: { color: colors.onPrimary },
  error: { color: colors.danger, marginBottom: spacing.sm, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  keyboardAvoiding: { maxHeight: '90%', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.lg, paddingBottom: spacing.xl,
  },
  modalTitle: { fontSize: typography.subtitle, fontWeight: '800', color: colors.primaryDark, marginBottom: spacing.lg, textAlign: 'center' },
  fieldLabel: { fontWeight: '600', color: colors.primaryDark, marginBottom: spacing.xs, marginTop: spacing.sm },
  input: {
    minHeight: layout.controlHeight, borderWidth: layout.borderWidth, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: typography.body, color: colors.text, backgroundColor: colors.background,
  },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  cancelBtn: { flex: 1, minHeight: layout.controlHeight, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  cancelText: { color: colors.primaryDark, fontWeight: '700' },
  saveBtn: { flex: 1, minHeight: layout.controlHeight, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  saveText: { color: colors.onPrimary, fontWeight: '700' },
});
