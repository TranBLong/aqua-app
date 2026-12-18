import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { DAY_LABELS } from '../constants';
import { useAppStyles, useAppTheme } from '../theme';

/**
 * Thẻ một lịch cho ăn.
 * item: { id, time, label, days, enabled }. onEdit / onDelete / onToggle.
 */
export function ScheduleItem({ item, onEdit, onDelete, onToggle }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  return (
    <TouchableOpacity
      style={[styles.card, !item.enabled && styles.cardDisabled]}
      onPress={() => onEdit(item)}
      onLongPress={() => onDelete(item)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Lịch ${item.time}${item.label ? `, ${item.label}` : ''}`}
    >
      <View style={styles.cardTop}>
        <Text style={styles.timeBig}>{item.time}</Text>
        <Switch
          value={!!item.enabled}
          onValueChange={(value) => onToggle(item, value)}
          trackColor={{ false: palette.border, true: palette.success }}
          thumbColor={palette.surface}
          accessibilityLabel={`Bật lịch ${item.time}`}
          accessibilityRole="switch"
        />
      </View>
      {!!item.label &&       <Text style={styles.label}>{item.label}</Text>}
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
      <TouchableOpacity style={styles.deleteLink} onPress={() => onDelete(item)} accessibilityRole="button" accessibilityLabel={`Xóa lịch ${item.time}`}>
        <Text style={styles.deleteText}>Xóa</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const createStyles = ({ colors, spacing, radius, shadow, typography, layout }) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md,
    ...shadow,
  },
  cardDisabled: { opacity: 0.55 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeBig: { fontSize: typography.title, fontWeight: '800', color: colors.primary },
  label: { color: colors.muted, marginTop: spacing.xs, fontSize: typography.caption + 2 },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  dayChip: { minWidth: layout.touchTarget, minHeight: layout.touchTarget, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  dayChipOn: { backgroundColor: colors.primary },
  dayChipText: { fontSize: typography.caption, fontWeight: '600', color: colors.primaryDark },
  dayChipTextOn: { color: colors.onPrimary },
  deleteLink: { alignSelf: 'flex-end', minHeight: layout.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.sm, marginTop: spacing.xs },
  deleteText: { color: colors.danger, fontWeight: '600', fontSize: typography.caption },
});
