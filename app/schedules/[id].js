import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { MAX_SCHEDULES } from '../../src/constants';
import { ErrorBanner, RetryButton, shared } from '../../src/ui';
import { useSchedules } from '../../src/hooks/useSchedules';
import { ScheduleItem } from '../../src/components/ScheduleItem';
import { ScheduleForm } from '../../src/components/ScheduleForm';
import { FeedButton } from '../../src/components/FeedButton';
import { formatFeedTime } from '../../src/utils';
import { useAppStyles, useAppTheme } from '../../src/theme';

/** Màn quản lý lịch cho ăn và nhật ký hoạt động. */
export default function SchedulesScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing, iconSize } = useAppTheme();
  const { id, name } = useLocalSearchParams();
  const schedule = useSchedules(id);

  return (
    <View style={[shared.screen, { backgroundColor: palette.background }]}>
      <Stack.Screen
        options={{
          title: name ? `Lịch cho ăn · ${name}` : 'Lịch cho ăn',
          headerRight: () => (
            <TouchableOpacity
              onPress={schedule.openAdd}
              disabled={!schedule.canAdd}
              style={[styles.headerAction, { opacity: schedule.canAdd ? 1 : 0.4 }]}
              accessibilityRole="button"
              accessibilityLabel="Thêm lịch cho ăn"
              accessibilityState={{ disabled: !schedule.canAdd }}
            >
              <Ionicons name="add-circle-outline" size={iconSize.lg} color={palette.onPrimary} />
              <Text style={[styles.headerBtn, { color: palette.onPrimary }]}>Thêm lịch</Text>
            </TouchableOpacity>
          ),
        }}
      />
      {schedule.schedules === null ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={schedule.schedules}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl }}
          refreshControl={<RefreshControl refreshing={schedule.refreshing} onRefresh={schedule.onRefresh} />}
          ListHeaderComponent={
            <View>
              {!!schedule.error && (
                <>
                  <ErrorBanner message={schedule.error} />
                  <RetryButton onPress={schedule.onRefresh} busy={schedule.refreshing} />
                </>
              )}
              {!schedule.canAdd && (
                <Text style={styles.limitHint}>Đã đủ {MAX_SCHEDULES} lịch — xóa bớt để thêm mới.</Text>
              )}
              <Text style={styles.sectionTitle}>Lịch đã đặt</Text>
            </View>
          }
          ListEmptyComponent={<Text style={styles.muted}>Chưa có lịch nào. Bấm “Thêm lịch” để tạo.</Text>}
          renderItem={({ item }) => (
            <ScheduleItem
              item={item}
              onEdit={schedule.openEdit}
              onDelete={schedule.confirmDelete}
              onToggle={schedule.toggleEnabled}
            />
          )}
          ListFooterComponent={
            <View style={{ marginTop: spacing.lg }}>
              <FeedButton
                variant="schedule"
                title={schedule.feeding ? 'Đang gửi...' : 'Cho ăn ngay'}
                loading={schedule.feeding}
                disabled={schedule.feeding}
                onPress={schedule.feedNow}
              />
              <Text style={styles.note}>
                Lịch chạy trên server (giờ Việt Nam). Server phải đang hoạt động để lịch được thực thi.
              </Text>
              <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Lịch sử cho ăn</Text>
              {schedule.logs === null ? (
                <ActivityIndicator color={palette.primary} style={{ marginVertical: spacing.lg }} />
              ) : schedule.logs.length === 0 ? (
                <Text style={styles.muted}>Chưa có lần cho ăn nào.</Text>
              ) : (
                schedule.logs.map((log) => (
                  <View key={log.id} style={styles.logRow}>
                    <Text style={styles.logText}>
                      {formatFeedTime(log.ts)} — {log.source === 'schedule' ? 'Theo lịch' : 'Thủ công'}
                    </Text>
                  </View>
                ))
              )}
            </View>
          }
        />
      )}
      <ScheduleForm
        visible={schedule.modalVisible}
        editing={schedule.editing}
        formTime={schedule.formTime}
        setFormTime={schedule.setFormTime}
        formDays={schedule.formDays}
        toggleDay={schedule.toggleDay}
        formLabel={schedule.formLabel}
        setFormLabel={schedule.setFormLabel}
        formEnabled={schedule.formEnabled}
        setFormEnabled={schedule.setFormEnabled}
        formError={schedule.formError}
        saving={schedule.saving}
        onClose={() => schedule.setModalVisible(false)}
        onSave={schedule.saveForm}
      />
    </View>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  headerAction: { minHeight: layout.touchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  headerBtn: { fontWeight: '700', fontSize: typography.caption + 2 },
  sectionTitle: { fontSize: typography.body, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  limitHint: { color: colors.warning, marginBottom: spacing.sm, textAlign: 'center', fontWeight: '600' },
  note: { color: colors.muted, fontSize: typography.caption, textAlign: 'center', marginTop: spacing.sm, lineHeight: typography.captionLineHeight },
  logRow: { backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.xs },
  logText: { color: colors.text, fontSize: typography.caption + 2 },
  muted: { color: colors.muted, textAlign: 'center', marginVertical: spacing.md },
});
