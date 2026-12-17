import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, subscribeNetworkRecovery } from '../../src/api';
import { uploadPondPhoto } from '../../src/storage';
import { DangerButton, PrimaryButton, RetryButton, ScreenLoading, ErrorBanner } from '../../src/ui';

export default function EditPondScreen() {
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
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) setPhoto(result.assets[0].uri);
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
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <ErrorBanner message={error} />
      {!!error && <RetryButton onPress={load} busy={loading} />}

      <Text style={styles.label}>Tên ao *</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Ao số 1" maxLength={60} />

      <Text style={styles.label}>pondId (không sửa được)</Text>
      <TextInput style={[styles.input, styles.readonly]} value={pondId} editable={false} />
      <Text style={styles.hint}>Phải trùng POND_ID trong firmware</Text>

      <Text style={styles.label}>Vị trí</Text>
      <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Đà Nẵng" maxLength={120} />

      <Text style={styles.label}>Loài nuôi</Text>
      <TextInput style={styles.input} value={species} onChangeText={setSpecies} placeholder="Tôm thẻ chân trắng" maxLength={60} />

      <Text style={styles.label}>Diện tích (m²)</Text>
      <TextInput style={styles.input} value={area} onChangeText={setArea} keyboardType="numeric" placeholder="500" />

      <Text style={styles.label}>Ảnh đại diện ao</Text>
      <TouchableOpacity style={styles.photoPicker} onPress={pickPhoto}>
        {photo || photoUrl ? (
          <Image source={{ uri: photo || photoUrl }} style={styles.photo} resizeMode="cover" />
        ) : (
          <Text style={styles.photoPlaceholder}>＋ Chọn ảnh ao</Text>
        )}
      </TouchableOpacity>

      <PrimaryButton title="Lưu thay đổi" busy={busy} onPress={submit} />
      <DangerButton title="Xóa ao" busy={busy} onPress={confirmDelete} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f2f8fb', flexGrow: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f2f8fb' },
  label: { fontWeight: '600', color: '#334', marginBottom: 6, marginTop: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 12, borderWidth: 1,
    borderColor: '#d5e3ea', fontSize: 16, marginBottom: 8,
  },
  readonly: { backgroundColor: '#eef3f6', color: '#556' },
  hint: { color: '#778', fontSize: 12, marginBottom: 8, marginTop: -4 },
  error: { color: '#c0392b', marginBottom: 12 },
  btn: { backgroundColor: '#0b6e99', borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 16 },
  btnDanger: { backgroundColor: '#c0392b', borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 12 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  photoPicker: {
    height: 180, borderRadius: 12, overflow: 'hidden', backgroundColor: '#e8f1f6',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { color: '#0b6e99', fontWeight: '700' },
});
