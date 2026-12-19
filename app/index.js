import React from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useAuth } from '../src/AuthContext';
import { PondCard } from '../src/components/PondCard';
import { PondListHeader } from '../src/components/PondListHeader';
import { PondSkeleton } from '../src/components/PondSkeleton';
import { usePondList } from '../src/hooks/usePondList';
import { useAppStyles, useAppTheme } from '../src/theme';

/** Màn danh sách ao, hỗ trợ tìm kiếm, lọc, làm mới và phân trang. */
export default function HomeScreen() {
  const styles = useAppStyles(createStyles);
  const { colors, iconSize } = useAppTheme();
  const router = useRouter();
  const { user } = useAuth();
  const list = usePondList(user);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerAction}
                onPress={() => router.push('/add-pond')}
                accessibilityRole="button"
                accessibilityLabel="Thêm ao mới"
              >
                <Ionicons name="add-circle-outline" size={iconSize.lg} color={colors.onPrimary} />
                <Text style={[styles.headerText, { color: colors.onPrimary }]}>Thêm</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.profileAction}
                onPress={() => router.push('/profile')}
                accessibilityRole="button"
                accessibilityLabel="Mở hồ sơ"
              >
                <Ionicons name="person-circle-outline" size={iconSize.xxl} color={colors.onPrimary} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      {list.ponds === null ? (
        <PondSkeleton />
      ) : (
        <FlatList
          data={list.pageItems}
          keyExtractor={(pond) => pond.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={list.refreshing}
              onRefresh={list.onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={(
            <PondListHeader
              userName={user?.displayName || user?.email || 'bạn'}
              pondCount={list.ponds.length}
              onlineCount={list.onlineCount}
              offlineCount={list.offlineCount}
              resultCount={list.sortedPonds.length}
              error={list.error}
              onRetry={list.load}
              searchText={list.searchText}
              onSearch={list.updateSearch}
              abnormalOnly={list.abnormalOnly}
              onToggleAbnormal={list.toggleAbnormal}
              connectionFilter={list.connectionFilter}
              onConnectionFilter={list.updateConnectionFilter}
              sortMode={list.sortMode}
              onSort={list.setSortMode}
              pageSizeDraft={list.pageSizeDraft}
              onPageSizeDraft={list.setPageSizeDraft}
              pageSizeError={list.pageSizeError}
              onApplyPageSize={list.applyPageSize}
              onAddPond={() => router.push('/add-pond')}
            />
          )}
          renderItem={({ item }) => (
            <PondCard
              pond={item}
              latest={list.latestMap[item.id] || item.latest}
              now={list.now}
              onPress={() => router.push({
                pathname: '/pond/[id]',
                params: { id: item.id, name: item.name },
              })}
            />
          )}
          ListFooterComponent={list.sortedPonds.length > 0 ? (
            <View>
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[
                    styles.pageButton,
                    { backgroundColor: colors.primary },
                    list.currentPage <= 1 && { backgroundColor: colors.disabled },
                  ]}
                  disabled={list.currentPage <= 1}
                  onPress={list.previousPage}
                  accessibilityRole="button"
                  accessibilityLabel="Trang trước"
                  accessibilityState={{ disabled: list.currentPage <= 1 }}
                >
                  <Ionicons name="chevron-back" size={iconSize.md} color={colors.onPrimary} />
                  <Text style={[styles.pageButtonText, { color: colors.onPrimary }]}>Trước</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.pageButton,
                    { backgroundColor: colors.primary },
                    list.currentPage >= list.totalPages && { backgroundColor: colors.disabled },
                  ]}
                  disabled={list.currentPage >= list.totalPages}
                  onPress={list.nextPage}
                  accessibilityRole="button"
                  accessibilityLabel="Trang sau"
                  accessibilityState={{ disabled: list.currentPage >= list.totalPages }}
                >
                  <Text style={[styles.pageButtonText, { color: colors.onPrimary }]}>Sau</Text>
                  <Ionicons name="chevron-forward" size={iconSize.md} color={colors.onPrimary} />
                </TouchableOpacity>
              </View>
              <View style={styles.jumpPage}>
                <Text style={[styles.pageInfo, { color: colors.text }]}>
                  Trang {list.currentPage}/{list.totalPages}
                </Text>
                <TextInput
                  style={[
                    styles.jumpPageInput,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.surface,
                    },
                  ]}
                  value={list.pageDraft}
                  onChangeText={list.setPageDraft}
                  keyboardType="number-pad"
                  maxLength={5}
                  placeholder="Trang"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Nhập số trang cần đến"
                />
                <TouchableOpacity
                  style={[styles.pageButton, { backgroundColor: colors.primary }]}
                  onPress={list.jumpToPage}
                  accessibilityRole="button"
                  accessibilityLabel="Chuyển đến trang đã nhập"
                >
                  <Text style={[styles.pageButtonText, { color: colors.onPrimary }]}>Đi</Text>
                </TouchableOpacity>
              </View>
              {!!list.pageError && (
                <Text style={[styles.pageError, { color: colors.danger }]}>
                  {list.pageError}
                </Text>
              )}
            </View>
          ) : null}
        />
      )}
    </View>
  );
}

const createStyles = ({ spacing, radius, typography, layout }) => StyleSheet.create({
  container: { flex: 1 },
  list: { padding: spacing.lg, flexGrow: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerAction: { minHeight: layout.touchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  profileAction: { minWidth: layout.touchTarget, minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  headerText: { fontWeight: '700', fontSize: typography.caption + 2 },
  pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  pageButton: { minHeight: layout.touchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, borderRadius: radius.sm, paddingHorizontal: spacing.md },
  pageButtonText: { fontWeight: '700' },
  pageInfo: { fontWeight: '600' },
  jumpPage: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  jumpPageInput: {
    width: 70,
    minHeight: layout.touchTarget,
    borderWidth: layout.borderWidth,
    borderRadius: radius.sm,
    textAlign: 'center',
    paddingHorizontal: spacing.xs,
  },
  pageError: { textAlign: 'center', fontSize: typography.caption, marginTop: spacing.xs },
});
