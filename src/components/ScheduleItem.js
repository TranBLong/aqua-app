import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { DAY_LABELS } from '../constants';

/**
 * Thẻ một lịch cho ăn.
 * item: { id, time, label, days, enabled }. onEdit / onDelete / onToggle.
 */
export function ScheduleItem({ item, onEdit, onDelete, onToggle }) {
  return (
    <TouchableOpacity
      style={[styles.card, !item.enabled && styles.cardDisabled]}
      onPress={() => onEdit(item)}
      onLongPress={() => onDelete(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardTop}>
        <Text style={styles.timeBig}>{item.time}</Text>
        <Switch value={!!item.enabled} onValueChange={(value) => onToggle(item, value)} />
      </View>
      {!!item.label && <Text style={styles.label}>{item.label}</Text>}
      <View style={styles.daysRow}>
        {DAY_LABELS.map((label, day) => {
          const active = Array.isArray(item.days) && item.days.includes(day);
          return (
            <View key={day} style={[styles.dayChip, active && styles.dayChipOn]}>
              <Text style={[styles.dayChipText, active && styles.dayChipTextOn]}>{label}</Text>
            </View>
          );
        })}
      </View>
      <TouchableOpacity style={styles.deleteLink} onPress={() => onDelete(item)}>
        <Text style={styles.deleteText}>Xóa</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  cardDisabled: { opacity: 0.55 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeBig: { fontSize: 28, fontWeight: '800', color: '#0b6e99' },
  label: { color: '#556', marginTop: 4, fontSize: 14 },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  dayChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: '#e8f1f6' },
  dayChipOn: { backgroundColor: '#0b6e99' },
  dayChipText: { fontSize: 12, fontWeight: '600', color: '#0b3d5c' },
  dayChipTextOn: { color: '#fff' },
  deleteLink: { alignSelf: 'flex-end', marginTop: 8 },
  deleteText: { color: '#c0392b', fontWeight: '600', fontSize: 13 },
});
