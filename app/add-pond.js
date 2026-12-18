import React, { useState } from 'react';
import {
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../src/api';
import { uploadPondPhoto } from '../src/storage';
import { PrimaryButton, ErrorBanner } from '../src/ui';
import { KeyboardAwareScrollView } from '../src/components/KeyboardAwareScrollView';
import { PondImage } from '../src/components/PondImage';
import { useAppStyles, useAppTheme } from '../src/theme';

/** Màn tạo ao, gồm thông tin cơ bản và ảnh đại diện tùy chọn. */
export default function AddPondScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, iconSize } = useAppTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [pondId, setPondId] = useState('pond1');
  const [location, setLocation] = useState('');
  const [species, setSpecies] = useState('');
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(null);

  const pickPhoto = async () => {
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Cần cấp quyền truy cập thư viện ảnh để chọn ảnh ao.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) setPhoto(result.assets[0]);
    } catch (e) {
      setError(`Không chọn được ảnh: ${e.message}`);
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!name.trim()) {
      errors.name = 'Vui lòng nhập tên ao.';
    } else if (name.trim().length > 60) {
      errors.name = 'Tên ao tối đa 60 ký tự.';
    }

    if (!/^[a-z0-9_]{3,30}$/.test(pondId)) {
      errors.pondId = 'pondId chỉ gồm chữ thường a-z, số 0-9 và dấu _ (3–30 ký tự).';
    }

    if (!area.trim()) {
      errors.area = 'Vui lòng nhập diện tích ao.';
    } else {
      const n = Number(area);
      if (!Number.isFinite(n) || n <= 0) {
        errors.area = 'Diện tích phải là số lớn hơn 0.';
      }
    }

    return errors;
  };

  const submit = async () => {
    setError('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) return;

    const body = {
      name: name.trim(),
      pondId,
      location: location.trim(),
      species: species.trim(),
      area: Number(area),
    };

    setBusy(true);
    try {
      if (photo) body.photoUrl = await uploadPondPhoto(photo, pondId);
      await api('/ponds', { method: 'POST', body });
      router.back();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.label, { color: palette.text }]}>Tên ao *</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={name} onChangeText={setName} placeholder="Ao số 1" accessibilityLabel="Tên ao" />
      {!!validateForm().name && (
        <Text style={styles.fieldError}>{validateForm().name}</Text>
      )}

      <Text style={[styles.label, { color: palette.text }]}>pondId * (phải trùng POND_ID trong firmware)</Text>
      <TextInput
        style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={pondId} onChangeText={(t) => setPondId(t.toLowerCase())}
        autoCapitalize="none" placeholder="pond1"
        accessibilityLabel="Mã ao"
      />
      {!!validateForm().pondId && (
        <Text style={styles.fieldError}>{validateForm().pondId}</Text>
      )}

      <Text style={[styles.label, { color: palette.text }]}>Vị trí</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={location} onChangeText={setLocation} placeholder="Đà Nẵng" accessibilityLabel="Vị trí ao" />

      <Text style={[styles.label, { color: palette.text }]}>Loài nuôi</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={species} onChangeText={setSpecies} placeholder="Tôm thẻ chân trắng" accessibilityLabel="Loài nuôi" />

      <Text style={[styles.label, { color: palette.text }]}>Diện tích (m²)</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={area} onChangeText={setArea} keyboardType="numeric" placeholder="500" accessibilityLabel="Diện tích ao" />
      {!!validateForm().area && (
        <Text style={styles.fieldError}>{validateForm().area}</Text>
      )}

      <Text style={styles.label}>Ảnh đại diện ao</Text>
      <TouchableOpacity
        style={styles.photoPicker}
        onPress={pickPhoto}
        accessibilityRole="button"
        accessibilityLabel="Chọn ảnh đại diện ao"
      >
        <PondImage uri={photo?.uri} style={styles.photo} />
        {!photo && (
          <View style={styles.photoOverlay}>
            <Ionicons name="image-outline" size={iconSize.lg} color={palette.primary} />
            <Text style={[styles.photoPlaceholder, { color: palette.primary }]}>Chọn ảnh ao</Text>
          </View>
        )}
      </TouchableOpacity>

      <ErrorBanner message={error} />
      <PrimaryButton
        title="Tạo ao"
        busy={busy}
        disabled={Object.keys(validateForm()).length > 0}
        onPress={submit}
      />
    </KeyboardAwareScrollView>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  container: { padding: spacing.lg, backgroundColor: colors.background, flexGrow: 1 },
  label: { fontWeight: '600', marginBottom: spacing.xs, marginTop: spacing.xs },
  input: {
    minHeight: layout.controlHeight, borderRadius: radius.md, padding: spacing.md, borderWidth: layout.borderWidth,
    borderColor: colors.border, fontSize: typography.body, marginBottom: spacing.sm,
  },
  fieldError: {
    color: colors.danger,
    fontSize: typography.caption,
    marginBottom: spacing.sm,
    marginTop: -spacing.xs,
  },
  photoPicker: {
    height: layout.pondPhotoHeight, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceAlt,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
  },
  photo: { position: 'absolute', width: '100%', height: '100%' },
  photoOverlay: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  photoPlaceholder: { fontWeight: '700' },
});
