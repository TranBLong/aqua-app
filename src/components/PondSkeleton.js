import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useAppStyles, useAppTheme } from '../theme';

/** Khung skeleton của danh sách ao trong lúc tải dữ liệu ban đầu. */
export function PondSkeleton() {
  const styles = useAppStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      accessibilityLabel="Đang tải danh sách ao"
      accessibilityLiveRegion="polite"
    >
      {[1, 2, 3].map((item) => (
        <View key={item} style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={[styles.title, { backgroundColor: colors.surfaceAlt }]} />
          <View style={[styles.subtitle, { backgroundColor: colors.surfaceAlt }]} />
          <View style={[styles.image, { backgroundColor: colors.surfaceAlt }]} />
          <View style={styles.metrics}>
            {[1, 2, 3, 4].map((metric) => (
              <View key={metric} style={[styles.metric, { backgroundColor: colors.surfaceAlt }]} />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const createStyles = ({ spacing, radius, shadow, layout }) => StyleSheet.create({
  list: { padding: spacing.lg },
  card: { borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, ...shadow },
  title: { width: '48%', height: spacing.lg, borderRadius: radius.sm },
  subtitle: { width: '70%', height: spacing.sm, borderRadius: radius.sm, marginTop: spacing.sm },
  image: { height: layout.pondCardImageHeight, borderRadius: radius.md, marginTop: spacing.md },
  metrics: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  metric: { flex: 1, height: spacing.xl, borderRadius: radius.sm },
});
