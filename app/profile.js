import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { updateProfile } from 'firebase/auth';
import { api, subscribeNetworkRecovery } from '../src/api';
import { KeyboardAwareScrollView } from '../src/components/KeyboardAwareScrollView';
import { useAuth, authErrorMessage } from '../src/AuthContext';
import { auth } from '../src/firebase';
import { Card, DangerButton, PrimaryButton, RetryButton, ScreenLoading, ErrorBanner, SectionTitle } from '../src/ui';
import { useAppStyles, useAppTheme, useThemeMode } from '../src/theme';

const THEME_OPTIONS = [
  { value: 'light', label: 'Sáng', icon: 'sunny-outline' },
  { value: 'dark', label: 'Tối', icon: 'moon-outline' },
  { value: 'system', label: 'Hệ thống', icon: 'phone-portrait-outline' },
];

/** Màn hồ sơ, đổi mật khẩu và đăng xuất. */
export default function ProfileScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, iconSize, spacing, radius, layout, typography } = useAppTheme();
  const { user, logout, changePassword } = useAuth();
  const { mode, setMode } = useThemeMode();

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwOk, setPwOk] = useState('');

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const me = await api('/users/me');
      setDisplayName(me.displayName || user?.displayName || '');
      setPhone(me.phone || '');
    } catch (e) {
      setError(e.message);
      setDisplayName(user?.displayName || '');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    const unsubscribe = subscribeNetworkRecovery(load);
    return unsubscribe;
  }, [load]);

  const saveProfile = async () => {
    setError('');
    setOkMsg('');
    if (displayName.trim().length > 60) return setError('Tên hiển thị tối đa 60 ký tự');
    if (phone.trim().length > 20) return setError('Số điện thoại tối đa 20 ký tự');

    setSaving(true);
    try {
      await api('/users/me', {
        method: 'PUT',
        body: { displayName: displayName.trim(), phone: phone.trim() },
      });
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: displayName.trim() });
      }
      setOkMsg('Đã lưu hồ sơ');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async () => {
    setPwError('');
    setPwOk('');
    if (!currentPw) return setPwError('Nhập mật khẩu hiện tại');
    if (newPw.length < 6) return setPwError('Mật khẩu mới tối thiểu 6 ký tự');
    if (newPw !== confirmPw) return setPwError('Mật khẩu nhập lại không khớp');

    setPwBusy(true);
    try {
      await changePassword(currentPw, newPw);
      setPwOk('Đổi mật khẩu thành công');
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (e) {
      setPwError(authErrorMessage(e));
    } finally {
      setPwBusy(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: logout },
    ]);
  };

  if (loading) {
    return <ScreenLoading label="Đang tải hồ sơ…" />;
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Card>
        <SectionTitle>Hồ sơ</SectionTitle>

        <Text style={[styles.label, { color: palette.text }]}>Email</Text>
        <TextInput style={[styles.input, styles.readonly, { backgroundColor: palette.surfaceAlt, color: palette.muted }]} value={user?.email || ''} editable={false} accessibilityLabel="Email" />

        <Text style={[styles.label, { color: palette.text }]}>Tên hiển thị</Text>
        <TextInput
          style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Tên của bạn"
          placeholderTextColor={palette.muted}
          maxLength={60}
          accessibilityLabel="Tên hiển thị"
        />

        <Text style={[styles.label, { color: palette.text }]}>Số điện thoại</Text>
        <TextInput
          style={[styles.input, { backgroundColor: palette.surface, color: palette.text }]}
          value={phone}
          onChangeText={setPhone}
          placeholder="090..."
          placeholderTextColor={palette.muted}
          keyboardType="phone-pad"
          maxLength={20}
          accessibilityLabel="Số điện thoại"
        />

        <ErrorBanner message={error} />
        {!!error && <RetryButton onPress={load} busy={loading} />}
        {!!okMsg && <Text style={[styles.ok, { color: palette.success }]}>{okMsg}</Text>}

        <PrimaryButton title="Lưu hồ sơ" busy={saving} onPress={saveProfile} />
      </Card>

      <Card>
        <SectionTitle>Đổi mật khẩu</SectionTitle>

        <Text style={[styles.label, { color: palette.text }]}>Mật khẩu hiện tại</Text>
        <PasswordInput
          value={currentPw}
          onChangeText={setCurrentPw}
          visible={showCurrentPw}
          onToggle={() => setShowCurrentPw((previous) => !previous)}
          placeholder="••••••"
          accessibilityLabel="Mật khẩu hiện tại"
          styles={styles}
          palette={palette}
          iconSize={iconSize.lg}
        />

        <Text style={[styles.label, { color: palette.text }]}>Mật khẩu mới</Text>
        <PasswordInput
          value={newPw}
          onChangeText={setNewPw}
          visible={showNewPw}
          onToggle={() => setShowNewPw((previous) => !previous)}
          placeholder="Tối thiểu 6 ký tự"
          accessibilityLabel="Mật khẩu mới"
          styles={styles}
          palette={palette}
          iconSize={iconSize.lg}
        />

        <Text style={[styles.label, { color: palette.text }]}>Nhập lại mật khẩu mới</Text>
        <PasswordInput
          value={confirmPw}
          onChangeText={setConfirmPw}
          visible={showConfirmPw}
          onToggle={() => setShowConfirmPw((previous) => !previous)}
          placeholder="••••••"
          accessibilityLabel="Nhập lại mật khẩu mới"
          styles={styles}
          palette={palette}
          iconSize={iconSize.lg}
        />

        <ErrorBanner message={pwError} />
        {!!pwOk && <Text style={styles.ok}>{pwOk}</Text>}

        <PrimaryButton title="Đổi mật khẩu" busy={pwBusy} onPress={onChangePassword} />
      </Card>

      <Card>
        <SectionTitle>Giao diện</SectionTitle>
        <Text style={[styles.label, { color: palette.text }]}>Chọn chế độ hiển thị</Text>
        <View style={styles.themeOptions}>
          {THEME_OPTIONS.map((item) => {
            const selected = mode === item.value;
            return (
              <TouchableOpacity
                key={item.value}
                onPress={() => setMode(item.value)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Giao diện ${item.label}`}
                style={[
                  styles.themeOption,
                  {
                    borderColor: selected ? palette.primary : palette.border,
                    backgroundColor: selected ? palette.surfaceAlt : palette.surface,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={iconSize.lg}
                  color={selected ? palette.primary : palette.muted}
                />
                <Text
                  style={[
                    styles.themeOptionLabel,
                    {
                      color: selected ? palette.primary : palette.text,
                      fontWeight: selected ? '700' : '500',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={[styles.themeHint, { color: palette.muted }]}>
          Giao diện được lưu tự động và áp dụng cho toàn bộ ứng dụng.
        </Text>
      </Card>

      <DangerButton title="Đăng xuất" onPress={confirmLogout} />
    </KeyboardAwareScrollView>
  );
}

function PasswordInput({
  value,
  onChangeText,
  visible,
  onToggle,
  placeholder,
  accessibilityLabel,
  styles,
  palette,
  iconSize,
}) {
  return (
    <View style={styles.passwordContainer}>
      <TextInput
        style={[
          styles.input,
          styles.passwordInput,
          { backgroundColor: palette.surface, color: palette.text },
        ]}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        accessibilityLabel={accessibilityLabel}
      />
      <TouchableOpacity
        style={styles.passwordToggle}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        accessibilityHint={`Chạm để ${visible ? 'ẩn' : 'hiện'} ${accessibilityLabel.toLowerCase()}`}
      >
        <Ionicons
          name={visible ? 'eye-off-outline' : 'eye-outline'}
          size={iconSize}
          color={palette.muted}
        />
      </TouchableOpacity>
    </View>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  container: { padding: spacing.lg, backgroundColor: colors.background, flexGrow: 1 },
  label: { fontWeight: '600', marginBottom: spacing.xs, marginTop: spacing.xs },
  input: {
    minHeight: layout.controlHeight, borderRadius: radius.md, padding: spacing.md, borderWidth: layout.borderWidth,
    borderColor: colors.border, fontSize: typography.body, marginBottom: spacing.sm,
  },
  passwordContainer: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: layout.touchTarget + spacing.xs },
  passwordToggle: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: spacing.sm,
    width: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeOptions: { flexDirection: 'row', gap: spacing.sm },
  themeOption: {
    flex: 1,
    minHeight: layout.controlHeight + spacing.lg,
    borderWidth: layout.borderWidth,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  themeOptionLabel: { marginTop: spacing.xs, fontSize: typography.caption },
  themeHint: { fontSize: typography.caption, marginTop: spacing.sm },
  readonly: {},
  ok: { marginVertical: spacing.sm, fontWeight: '600' },
});
