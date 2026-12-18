import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, subscribeNetworkRecovery } from '../../src/api';
import { uploadPondPhoto } from '../../src/storage';
import { DangerButton, PrimaryButton, RetryButton, ScreenLoading, ErrorBanner } from '../../src/ui';
import { KeyboardAwareScrollView } from '../../src/components/KeyboardAwareScrollView';
import { PondImage } from '../../src/components/PondImage';
import { useAppStyles, useAppTheme } from '../../src/theme';

/** Màn chỉnh sửa thông tin, ảnh đại diện hoặc xóa ao. */
export default function EditPondScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing, iconSize } = useAppTheme();
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [name, setName] = useState('');
  const [pondId, setPondId] = useState('');
  const [location, setLocation] = useState('');
  const [species, setSpecies] = useState('');
  const [area, setArea] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);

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

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const data = await api(`/ponds/${id}`);
      setName(data.name || '');
      setPondId(data.pondId || data.id || id);
      setLocation(data.location || '');
      setSpecies(data.species || '');
      setArea(data.area != null ? String(data.area) : '');
      setPhotoUrl(data.photoUrl || null);
      setPhoto(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(load);
    return unsubscribe;
  }, [load]);

  const submit = async () => {
    setError('');
    if (!name.trim()) return setError('Bạn chưa nhập tên ao');
    if (name.trim().length > 60) return setError('Tên ao tối đa 60 ký tự');
    if (location.trim().length > 120) return setError('Vị trí tối đa 120 ký tự');
    if (species.trim().length > 60) return setError('Loài nuôi tối đa 60 ký tự');

    const body = {
      name: name.trim(),
      location: location.trim(),
      species: species.trim(),
    };
    if (area.trim() !== '') {
      const n = Number(area);
      if (!Number.isFinite(n) || n < 0) return setError('Diện tích phải ≥ 0');
      body.area = n;
    }

    setBusy(true);
    try {
      if (photo) body.photoUrl = await uploadPondPhoto(photo, id);
      await api(`/ponds/${id}`, { method: 'PUT', body });
      router.back();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert(
      'Xóa ao',
      'Bạn chắc chắn muốn xóa ao này?\nToàn bộ dữ liệu cảm biến, cảnh báo và lịch cho ăn sẽ bị xóa vĩnh viễn.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await api(`/ponds/${id}`, { method: 'DELETE' });
              router.replace('/');
            } catch (e) {
              setError(e.message);
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <ScreenLoading label="Đang tải thông tin ao…" />;
  }

  return (
    <KeyboardAwareScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <ErrorBanner message={error} />
      {!!error && <RetryButton onPress={load} busy={loading} />}

      <Text style={[styles.label, { color: palette.text }]}>Tên ao *</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={name} onChangeText={setName} placeholder="Ao số 1" maxLength={60} accessibilityLabel="Tên ao" />

      <Text style={[styles.label, { color: palette.text }]}>pondId (không sửa được)</Text>
      <TextInput style={[styles.input, styles.readonly, { backgroundColor: palette.surfaceAlt, color: palette.muted }]} value={pondId} editable={false} accessibilityLabel="Mã ao" />
      <Text style={[styles.hint, { color: palette.muted }]}>Phải trùng POND_ID trong firmware</Text>

      <Text style={[styles.label, { color: palette.text }]}>Vị trí</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={location} onChangeText={setLocation} placeholder="Đà Nẵng" maxLength={120} accessibilityLabel="Vị trí ao" />

      <Text style={[styles.label, { color: palette.text }]}>Loài nuôi</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={species} onChangeText={setSpecies} placeholder="Tôm thẻ chân trắng" maxLength={60} accessibilityLabel="Loài nuôi" />

      <Text style={[styles.label, { color: palette.text }]}>Diện tích (m²)</Text>
      <TextInput style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]} value={area} onChangeText={setArea} keyboardType="numeric" placeholder="500" accessibilityLabel="Diện tích ao" />

      <Text style={styles.label}>Ảnh đại diện ao</Text>
      <TouchableOpacity
        style={styles.photoPicker}
        onPress={pickPhoto}
        accessibilityRole="button"
        accessibilityLabel="Chọn ảnh đại diện ao"
      >
        <PondImage uri={photo?.uri || photoUrl} style={styles.photo} />
        {!photo && !photoUrl && (
          <View style={styles.photoOverlay}>
            <Ionicons name="image-outline" size={iconSize.lg} color={palette.primary} />
            <Text style={[styles.photoPlaceholder, { color: palette.primary }]}>Chọn ảnh ao</Text>
          </View>
        )}
      </TouchableOpacity>

      <PrimaryButton title="Lưu thay đổi" busy={busy} onPress={submit} />
      <DangerButton title="Xóa ao" busy={busy} onPress={confirmDelete} style={{ marginTop: spacing.md }} />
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
  readonly: {},
  hint: { fontSize: typography.caption, marginBottom: spacing.sm, marginTop: -spacing.xs },
  photoPicker: {
    height: layout.pondPhotoHeight, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceAlt,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
  },
  photo: { position: 'absolute', width: '100%', height: '100%' },
  photoOverlay: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  photoPlaceholder: { fontWeight: '700' },
});
