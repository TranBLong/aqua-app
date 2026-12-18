import React from 'react';
import {
  ActivityIndicator, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStyles, useAppTheme } from './theme';
export { EmptyState } from './components/EmptyState';

/** Khung nội dung chuẩn cho các màn hình. */
export function Card({ children, style }) {
  const styles = useAppStyles(createStyles);
  const theme = useAppTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }, style]}>
      {children}
    </View>
  );
}

/** Nút chính có trạng thái tải và vùng chạm thân thiện với trợ năng. */
export function PrimaryButton({ title, onPress, busy, disabled, style, accessibilityLabel }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  return (
    <TouchableOpacity
      style={[styles.btnPrimary, { backgroundColor: palette.primary }, (busy || disabled) && styles.disabled, style]}
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !!(busy || disabled), busy: !!busy }}
    >
      {busy
        ? <ActivityIndicator color={palette.onPrimary} />
        : <Text style={[styles.btnText, { color: palette.onPrimary }]}>{title}</Text>}
    </TouchableOpacity>
  );
}

/** Nút thao tác phá hủy có trạng thái tải. */
export function DangerButton({ title, onPress, busy, disabled, style, accessibilityLabel }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  return (
    <TouchableOpacity
      style={[styles.btnPrimary, { backgroundColor: palette.danger }, (busy || disabled) && styles.disabled, style]}
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !!(busy || disabled), busy: !!busy }}
    >
      {busy
        ? <ActivityIndicator color={palette.onPrimary} />
        : <Text style={[styles.btnText, { color: palette.onPrimary }]}>{title}</Text>}
    </TouchableOpacity>
  );
}

/** Huy hiệu trạng thái có màu nền/chữ theo ngữ nghĩa. */
export function Badge({ label, tone = 'muted', iconName }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  const map = {
    online: { bg: palette.successSurface, color: palette.success },
    offline: { bg: palette.surfaceAlt, color: palette.muted },
    alert: { bg: palette.dangerSurface, color: palette.danger },
    muted: { bg: palette.surfaceAlt, color: palette.text },
    mqtt: { bg: palette.primary, color: palette.onPrimary },
  };
  const toneColors = map[tone] || map.muted;
  return (
    <View style={[styles.badge, { backgroundColor: toneColors.bg }]}>
      {iconName && <Ionicons name={iconName} size={14} color={toneColors.color} />}
      <Text style={[styles.badgeText, { color: toneColors.color }]}>{label}</Text>
    </View>
  );
}

/** Banner lỗi/thông tin có icon và thông báo dễ đọc. */
export function ErrorBanner({ message }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  if (!message) return null;
  const isNetwork = /mạng|kết nối|API|WiFi|timeout|AbortError|phản hồi quá lâu/i.test(message);
  return (
    <View style={[styles.banner, {
      backgroundColor: isNetwork ? palette.warningSurface : palette.dangerSurface,
      borderColor: isNetwork ? palette.warning : palette.danger,
    }]}>
      <Ionicons
        name={isNetwork ? 'cloud-offline-outline' : 'alert-circle-outline'}
        size={18}
        color={isNetwork ? palette.warning : palette.danger}
      />
      <Text style={[styles.bannerText, { color: isNetwork ? palette.warning : palette.danger }]}>
        {message}
      </Text>
    </View>
  );
}

/** Bộ tải nội dung chuẩn của ứng dụng. */
export function ScreenLoading({ label }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={palette.primary} />
      {!!label && <Text style={[styles.loadingLabel, { color: palette.muted }]}>{label}</Text>}
    </View>
  );
}

/** Tiêu đề một nhóm nội dung. */
export function SectionTitle({ children, style }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  return <Text style={[styles.sectionTitle, { color: palette.primaryDark }, style]}>{children}</Text>;
}

/** Nút tải lại có trạng thái chờ. */
export function RetryButton({ onPress, title = 'Thử lại', busy = false }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  return (
    <TouchableOpacity
      style={[styles.retryButton, { backgroundColor: palette.primary }, busy && styles.disabled]}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: busy, busy }}
    >
      {busy
        ? <ActivityIndicator color={palette.onPrimary} />
        : <Text style={[styles.retryText, { color: palette.onPrimary }]}>{title}</Text>}
    </TouchableOpacity>
  );
}

/** Chip lọc có vùng chạm tối thiểu 44 dp. */
export function FilterChip({ label, active, onPress, activeColor }) {
  const styles = useAppStyles(createStyles);
  const { colors: palette } = useAppTheme();
  const color = activeColor || palette.primary;
  return (
    <TouchableOpacity
      style={[
        styles.chip,
        { backgroundColor: palette.surface, borderColor: palette.border },
        active && { backgroundColor: color, borderColor: color },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
    >
      <Text style={[styles.chipText, { color: active ? palette.onPrimary : palette.primaryDark }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const createStyles = ({ spacing: space, radius: corners, shadow: cardShadow, typography: type }) => StyleSheet.create({
  card: {
    borderRadius: corners.lg,
    padding: space.lg,
    marginBottom: space.md,
    ...cardShadow,
  },
  btnPrimary: {
    minHeight: 44,
    borderRadius: corners.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.6 },
  btnText: { fontWeight: '700', fontSize: type.body },
  badge: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: corners.pill,
  },
  badgeText: { fontWeight: '700', fontSize: type.caption },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: corners.md,
    padding: space.md,
    marginBottom: space.md,
    borderWidth: 1,
  },
  bannerText: { flexShrink: 1, fontWeight: '600', textAlign: 'center' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  loadingLabel: { marginTop: space.md, textAlign: 'center' },
  sectionTitle: { fontWeight: '700', fontSize: type.body, marginBottom: space.sm },
  retryButton: {
    minHeight: 44,
    borderRadius: corners.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: space.sm,
  },
  retryText: { fontWeight: '700' },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: corners.pill,
    borderWidth: 1,
  },
  chipText: { fontWeight: '600', fontSize: type.caption },
});

/** Bố cục chung không phụ thuộc màu; màu nền được đặt theo theme tại màn hình. */
export const shared = StyleSheet.create({
  screen: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
