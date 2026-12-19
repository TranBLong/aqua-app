import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from './EmptyState';
import { ErrorBanner, RetryButton } from '../ui';
import { useAppStyles, useAppTheme } from '../theme';

const SORT_OPTIONS = [
  { key: 'name', label: 'Tên ao', icon: 'text-outline' },
  { key: 'online', label: 'Online trước', icon: 'wifi-outline' },
  { key: 'abnormal', label: 'Bất thường trước', icon: 'alert-circle-outline' },
];

/** Phần đầu danh sách ao: tìm kiếm, lọc, sắp xếp và phân trang. */
export function PondListHeader({
  userName,
  pondCount,
  onlineCount,
  offlineCount,
  resultCount,
  error,
  onRetry,
  searchText,
  onSearch,
  abnormalOnly,
  onToggleAbnormal,
  connectionFilter,
  onConnectionFilter,
  sortMode,
  onSort,
  pageSizeDraft,
  onPageSizeDraft,
  pageSizeError,
  onApplyPageSize,
  onAddPond,
}) {
  const styles = useAppStyles(createStyles);
  const { colors, iconSize } = useAppTheme();
  return (
    <View>
      <Text style={[styles.hello, { color: colors.text }]}>Xin chào, {userName}</Text>
      {!!error && <ErrorBanner message={error} />}
      {!!error && <RetryButton onPress={onRetry} />}

      <View style={[styles.summaryBar, { backgroundColor: colors.surfaceAlt }]}>
        <Text style={[styles.summaryText, { color: colors.primaryDark }]}>
          {onlineCount} ao online / tổng {pondCount} ao
        </Text>
        <Text style={[styles.summaryText, { color: colors.primaryDark }]}>
          {offlineCount} ao offline
        </Text>
        <Text style={[styles.summaryText, { color: colors.primaryDark }]}>
          Hiển thị {resultCount} kết quả
        </Text>
      </View>

      <Text style={[styles.controlLabel, { color: colors.text }]}>Trạng thái kết nối:</Text>
      <View style={styles.controlRow}>
        {[
          { key: 'all', label: `Tất cả (${pondCount})` },
          { key: 'online', label: `Online (${onlineCount})` },
          { key: 'offline', label: `Offline (${offlineCount})` },
        ].map((item) => {
          const active = connectionFilter === item.key;

          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.optionButton,
                { backgroundColor: colors.surface, borderColor: colors.border },
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => onConnectionFilter(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.optionText, { color: active ? colors.onPrimary : colors.primaryDark }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.searchWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={iconSize.lg} color={colors.muted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Tìm tên, mã ao, vị trí hoặc loài nuôi"
          placeholderTextColor={colors.muted}
          value={searchText}
          onChangeText={onSearch}
          clearButtonMode="while-editing"
          accessibilityLabel="Tìm kiếm ao"
        />
      </View>

      <TouchableOpacity
        style={[
          styles.filterButton,
          { backgroundColor: colors.surface, borderColor: colors.border },
          abnormalOnly && { backgroundColor: colors.warningSurface, borderColor: colors.warning },
        ]}
        onPress={onToggleAbnormal}
        accessibilityRole="button"
        accessibilityLabel={abnormalOnly ? 'Bỏ lọc ao bất thường' : 'Chỉ xem ao bất thường'}
        accessibilityState={{ selected: abnormalOnly }}
      >
        <Ionicons
          name={abnormalOnly ? 'checkmark-circle-outline' : 'alert-circle-outline'}
        size={iconSize.md}
          color={abnormalOnly ? colors.warning : colors.text}
        />
        <Text style={[styles.filterButtonText, { color: abnormalOnly ? colors.warning : colors.text }]}>
          {abnormalOnly ? 'Đang lọc ao bất thường' : 'Chỉ xem ao bất thường'}
        </Text>
      </TouchableOpacity>

      <Text style={[styles.controlLabel, { color: colors.text }]}>Sắp xếp:</Text>
      <View style={styles.controlRow}>
        {SORT_OPTIONS.map((item) => {
          const active = sortMode === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.optionButton,
                { backgroundColor: colors.surface, borderColor: colors.border },
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => onSort(item.key)}
              accessibilityRole="button"
              accessibilityLabel={`Sắp xếp: ${item.label}`}
              accessibilityState={{ selected: active }}
            >
              <Ionicons name={item.icon} size={iconSize.sm} color={active ? colors.onPrimary : colors.primaryDark} />
              <Text style={[styles.optionText, { color: active ? colors.onPrimary : colors.primaryDark }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.controlLabel, { color: colors.text }]}>Số ao mỗi trang (1–1000):</Text>
      <View style={styles.pageSizeRow}>
        <TextInput
          style={[styles.pageSizeInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          value={pageSizeDraft}
          onChangeText={onPageSizeDraft}
          keyboardType="number-pad"
          placeholder="Nhập số ao"
          placeholderTextColor={colors.muted}
          maxLength={4}
          accessibilityLabel="Số ao mỗi trang"
        />
        <TouchableOpacity
          style={[styles.applyButton, { backgroundColor: colors.primary }]}
          onPress={onApplyPageSize}
          accessibilityRole="button"
          accessibilityLabel="Áp dụng số ao mỗi trang"
        >
          <Text style={[styles.applyButtonText, { color: colors.onPrimary }]}>Áp dụng</Text>
        </TouchableOpacity>
      </View>
      {!!pageSizeError && <Text style={[styles.pageSizeError, { color: colors.danger }]}>{pageSizeError}</Text>}

      {pondCount === 0 && (
        <EmptyState
          title="Bạn chưa có ao nào."
          hint="Tạo ao đầu tiên để theo dõi dữ liệu và điều khiển thiết bị."
          actionLabel="Thêm ao"
          onAction={onAddPond}
        />
      )}
      {pondCount > 0 && resultCount === 0 && (
        <EmptyState title="Không tìm thấy ao phù hợp." iconName="search-outline" />
      )}
    </View>
  );
}

const createStyles = ({ spacing, radius, typography, layout }) => StyleSheet.create({
  hello: { fontSize: typography.body, marginBottom: spacing.md, fontWeight: '600' },
  summaryBar: { borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.md, gap: spacing.xs },
  summaryText: { fontWeight: '600', textAlign: 'center' },
  searchWrap: { minHeight: layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: layout.borderWidth, borderRadius: radius.md, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  searchInput: { flex: 1, minHeight: layout.touchTarget, fontSize: typography.caption + 2 },
  filterButton: { minHeight: layout.touchTarget, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, borderWidth: layout.borderWidth, borderRadius: radius.md, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  filterButtonText: { fontWeight: '600', textAlign: 'center' },
  controlLabel: { fontSize: typography.caption + 2, fontWeight: '700', marginBottom: spacing.sm },
  controlRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  optionButton: { minHeight: layout.touchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, borderWidth: layout.borderWidth, borderRadius: radius.sm, paddingHorizontal: spacing.sm },
  optionText: { fontSize: typography.caption, fontWeight: '600' },
  pageSizeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  pageSizeInput: { flex: 1, minHeight: layout.controlHeight, borderWidth: layout.borderWidth, borderRadius: radius.md, paddingHorizontal: spacing.md, fontSize: typography.body },
  applyButton: { minHeight: layout.controlHeight, justifyContent: 'center', borderRadius: radius.md, paddingHorizontal: spacing.md },
  applyButtonText: { fontWeight: '700' },
  pageSizeError: { fontSize: typography.caption, marginBottom: spacing.sm },
});
