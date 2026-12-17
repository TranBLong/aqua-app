import React from 'react';
import { Modal, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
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
  const timeError = formTime && !TIME_REGEX.test(formTime)
    ? 'Giờ phải đúng định dạng HH:mm (00:00–23:59).'
    : '';

  const daysError = formDays.length === 0
    ? 'Chọn ít nhất một ngày.'
    : '';

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalBox}>
          <Text style={styles.modalTitle}>{editing ? 'Sửa lịch' : 'Thêm lịch cho ăn'}</Text>
          <Text style={styles.fieldLabel}>Giờ (HH:mm)</Text>
          <TextInput
            style={styles.input}
            value={formTime}
            onChangeText={(text) => setFormTime(formatTimeInput(text))}
            placeholder="08:30"
            placeholderTextColor="#99a"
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
            placeholderTextColor="#99a"
            maxLength={60}
          />
          <View style={styles.switchRow}>
            <Text style={styles.fieldLabel}>Bật lịch</Text>
            <Switch value={formEnabled} onValueChange={setFormEnabled} />
          </View>
          {!!formError && <Text style={styles.error}>{formError}</Text>}
          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveBtn,
                (saving || !!timeError || !!daysError) && { opacity: 0.6 },
              ]}
              onPress={onSave}
              disabled={saving || !!timeError || !!daysError}
            >
              <Text style={styles.saveText}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  dayChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: '#e8f1f6' },
  dayChipOn: { backgroundColor: '#0b6e99' },
  dayChipText: { fontSize: 12, fontWeight: '600', color: '#0b3d5c' },
  dayChipTextOn: { color: '#fff' },
  error: { color: '#c0392b', marginBottom: 8, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18,
    padding: 20, paddingBottom: 32,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0b3d5c', marginBottom: 16, textAlign: 'center' },
  fieldLabel: { fontWeight: '600', color: '#0b3d5c', marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1, borderColor: '#cde0ea', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: '#223', backgroundColor: '#fafcfe',
  },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center', backgroundColor: '#e8f1f6' },
  cancelText: { color: '#0b3d5c', fontWeight: '700' },
  saveBtn: { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center', backgroundColor: '#0b6e99' },
  saveText: { color: '#fff', fontWeight: '700' },
});
