import React, { useState } from 'react';
import {
  ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../src/api';
import { uploadPondPhoto } from '../src/storage';
import { PrimaryButton, ErrorBanner } from '../src/ui';

export default function AddPondScreen() {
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
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) setPhoto(result.assets[0].uri);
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
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Tên ao *</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Ao số 1" />
      {!!validateForm().name && (
        <Text style={styles.fieldError}>{validateForm().name}</Text>
      )}

      <Text style={styles.label}>pondId * (phải trùng POND_ID trong firmware)</Text>
      <TextInput
        style={styles.input} value={pondId} onChangeText={(t) => setPondId(t.toLowerCase())}
        autoCapitalize="none" placeholder="pond1"
      />
      {!!validateForm().pondId && (
        <Text style={styles.fieldError}>{validateForm().pondId}</Text>
      )}

      <Text style={styles.label}>Vị trí</Text>
      <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Đà Nẵng" />

      <Text style={styles.label}>Loài nuôi</Text>
      <TextInput style={styles.input} value={species} onChangeText={setSpecies} placeholder="Tôm thẻ chân trắng" />

      <Text style={styles.label}>Diện tích (m²)</Text>
      <TextInput style={styles.input} value={area} onChangeText={setArea} keyboardType="numeric" placeholder="500" />
      {!!validateForm().area && (
        <Text style={styles.fieldError}>{validateForm().area}</Text>
      )}

      <Text style={styles.label}>Ảnh đại diện ao</Text>
      <TouchableOpacity style={styles.photoPicker} onPress={pickPhoto}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
        ) : (
          <Text style={styles.photoPlaceholder}>＋ Chọn ảnh ao</Text>
        )}
      </TouchableOpacity>

      <ErrorBanner message={error} />
      <PrimaryButton
        title="Tạo ao"
        busy={busy}
        disabled={Object.keys(validateForm()).length > 0}
        onPress={submit}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f2f8fb', flexGrow: 1 },
  label: { fontWeight: '600', color: '#334', marginBottom: 6, marginTop: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 12, borderWidth: 1,
    borderColor: '#d5e3ea', fontSize: 16, marginBottom: 8,
  },
  error: { color: '#c0392b', marginVertical: 10 },
  fieldError: {
    color: '#c0392b',
    fontSize: 12,
    marginBottom: 8,
    marginTop: -4,
  },
  photoPicker: {
    height: 180, borderRadius: 12, overflow: 'hidden', backgroundColor: '#e8f1f6',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { color: '#0b6e99', fontWeight: '700' },
  btn: { backgroundColor: '#0b6e99', borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 16 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
