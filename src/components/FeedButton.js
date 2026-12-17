import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

/**
 * Nút cho ăn. title do màn hình truyền để giữ đúng chữ cũ.
 * compact=false: nút trên màn ao (padding 14). compact=true: màn lịch (padding 15).
 */
export function FeedButton({ title, disabled, onPress, variant = 'pond' }) {
  const isSchedule = variant === 'schedule';
  return (
    <TouchableOpacity
      style={[
        styles.btn,
        isSchedule ? styles.schedule : styles.pond,
        disabled && { opacity: isSchedule ? 0.6 : 0.5 },
      ]}
      disabled={disabled}
      onPress={onPress}
    >
      <Text style={styles.text}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { backgroundColor: '#e67e22', borderRadius: 10, alignItems: 'center' },
  pond: { padding: 14, marginTop: 12 },
  schedule: { padding: 15 },
  text: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
