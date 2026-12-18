import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStyles, useAppTheme } from '../theme';

/** Ảnh đại diện ao; hiển thị biểu tượng mặc định khi thiếu hoặc lỗi ảnh. */
export function PondImage({ uri, style, accessibilityLabel = 'Ảnh đại diện ao' }) {
  const styles = useAppStyles(createStyles);
  const { colors, iconSize } = useAppTheme();
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [uri]);

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceAlt }, style]}>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityLabel={accessibilityLabel}
        />
      ) : (
        <Ionicons
          name="water-outline"
          size={iconSize.feature}
          color={colors.primary}
          accessibilityLabel={accessibilityLabel}
        />
      )}
    </View>
  );
}

const createStyles = () => StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
