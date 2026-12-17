import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { MAX_SCHEDULES } from '../../src/constants';
import { ErrorBanner, RetryButton, shared } from '../../src/ui';
import { useSchedules } from '../../src/hooks/useSchedules';
import { ScheduleItem } from '../../src/components/ScheduleItem';
import { ScheduleForm } from '../../src/components/ScheduleForm';
import { FeedButton } from '../../src/components/FeedButton';
import { formatFeedTime } from '../../src/utils';

/** Màn lịch cho ăn: danh sách lịch, form và nhật ký. */
export default function SchedulesScreen() {
  const { id, name } = useLocalSearchParams();
  const schedule = useSchedules(id);

  return (
    <View style={shared.screen}>
      <Stack.Screen
        options={{
          title: name ? `Lịch cho ăn · ${name}` : 'Lịch cho ăn',
          headerRight: () => (
            <TouchableOpacity onPress={schedule.openAdd} disabled={!schedule.canAdd} style={{ opacity: schedule.canAdd ? 1 : 0.4 }}>
              <Text style={styles.headerBtn}>＋ Thêm lịch</Text>
            </TouchableOpacity>
          ),
        }}
      />
      {schedule.schedules === null ? (
        <ActivityIndicator size="large" color="#0b6e99" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={schedule.schedules}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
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
          ListEmptyComponent={<Text style={styles.muted}>Chưa có lịch nào. Bấm "＋ Thêm lịch" để tạo.</Text>}
          renderItem={({ item }) => (
            <ScheduleItem
              item={item}
              onEdit={schedule.openEdit}
              onDelete={schedule.confirmDelete}
              onToggle={schedule.toggleEnabled}
            />
          )}
          ListFooterComponent={
            <View style={{ marginTop: 20 }}>
              <FeedButton
                variant="schedule"
                title={schedule.feeding ? 'Đang gửi...' : '🍤 Cho ăn ngay'}
                disabled={schedule.feeding}
                onPress={schedule.feedNow}
              />
              <Text style={styles.note}>
                Lịch chạy trên server (giờ Việt Nam). Server phải đang hoạt động để lịch được thực thi.
              </Text>
              <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Lịch sử cho ăn</Text>
              {schedule.logs === null ? (
                <ActivityIndicator color="#0b6e99" style={{ marginVertical: 16 }} />
              ) : schedule.logs.length === 0 ? (
                <Text style={styles.muted}>Chưa có lần cho ăn nào.</Text>
              ) : (
                schedule.logs.map((log) => (
                  <View key={log.id} style={styles.logRow}>
                    <Text style={styles.logText}>
                      🍤 {formatFeedTime(log.ts)} — {log.source === 'schedule' ? 'Theo lịch' : 'Thủ công'}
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

const styles = StyleSheet.create({
  headerBtn: { color: '#fff', fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0b3d5c', marginBottom: 10 },
  limitHint: { color: '#e67e22', marginBottom: 8, textAlign: 'center', fontWeight: '600' },
  note: { color: '#778', fontSize: 12, textAlign: 'center', marginTop: 10, lineHeight: 18 },
  logRow: { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 6 },
  logText: { color: '#334', fontSize: 14 },
  muted: { color: '#778', textAlign: 'center', marginVertical: 12 },
});
