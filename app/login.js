import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, authErrorMessage } from '../src/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStyles, useAppTheme } from '../src/theme';
import { Card, PrimaryButton, ErrorBanner } from '../src/ui';

/** Màn đăng nhập/đăng ký và khôi phục mật khẩu. */
export default function LoginScreen() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, iconSize } = useAppTheme();
  const { login, register, resetPassword } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const validateForm = () => {
    const errors = {};

    const normalizedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!normalizedEmail) {
      errors.email = 'Vui lòng nhập email.';
    } else if (!emailRegex.test(normalizedEmail)) {
      errors.email = 'Email không đúng định dạng.';
    }

    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu.';
    } else if (password.length < 6) {
      errors.password = 'Mật khẩu phải có ít nhất 6 ký tự.';
    }

    return errors;
  };

  const submit = async () => {
    setError('');
    setInfo('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      if (isRegister) await register(email.trim(), password, name);
      else await login(email.trim(), password);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) return setError('Bạn chưa nhập email');
    setBusy(true);
    try {
      await resetPassword(email);
      setInfo('Đã gửi email đặt lại mật khẩu. Hãy kiểm tra hộp thư.');
    } catch (e) {
      if (e.code === 'auth/user-not-found') setError('Không tìm thấy tài khoản với email này');
      else setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <LinearGradient colors={[palette.primary, palette.primaryDark]} style={styles.gradient}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Ionicons name="fish-outline" size={iconSize.brand} color={palette.onPrimary} style={styles.logo} />
          <Text style={[styles.title, { color: palette.onPrimary }]}>AquaFarm</Text>
          <Text style={[styles.sub, { color: palette.onPrimary }]}>{isRegister ? 'Tạo tài khoản mới' : 'Đăng nhập để tiếp tục'}</Text>

          <Card style={styles.formCard}>
            {isRegister && (
              <TextInput style={[styles.input, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]} placeholder="Tên hiển thị" placeholderTextColor={palette.muted} value={name} onChangeText={setName} accessibilityLabel="Tên hiển thị" />
            )}
            <TextInput
              style={[styles.input, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
              placeholder="Email"
              placeholderTextColor={palette.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              accessibilityLabel="Email"
            />
            {!!validateForm().email && (
              <Text style={styles.fieldError}>{validateForm().email}</Text>
            )}
            <View style={styles.passwordContainer}>
              <TextInput
                style={[
                  styles.input,
                  styles.passwordInput,
                  { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
                ]}
                placeholder="Mật khẩu"
                placeholderTextColor={palette.muted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={submit}
                accessibilityLabel="Mật khẩu"
              />
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPassword((previous) => !previous)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                accessibilityHint="Chạm để hiện hoặc ẩn mật khẩu"
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={iconSize.lg}
                  color={palette.muted}
                />
              </TouchableOpacity>
            </View>
            {!!validateForm().password && (
              <Text style={styles.fieldError}>{validateForm().password}</Text>
            )}

            {!isRegister && (
              <TouchableOpacity onPress={forgot} disabled={busy} style={styles.linkTouch} accessibilityRole="button" accessibilityLabel="Quên mật khẩu">
                <Text style={[styles.forgot, { color: palette.primary } ]}>Quên mật khẩu?</Text>
              </TouchableOpacity>
            )}

            <ErrorBanner message={error} />
            {!!info && <Text style={[styles.info, { color: palette.success }]}>{info}</Text>}

            <PrimaryButton
              title={isRegister ? 'Đăng ký' : 'Đăng nhập'}
              busy={busy}
              disabled={Object.keys(validateForm()).length > 0}
              onPress={submit}
            />

            <TouchableOpacity
              onPress={() => { setIsRegister(!isRegister); setError(''); setInfo(''); }}
              style={styles.linkTouch}
              accessibilityRole="button"
              accessibilityLabel={isRegister ? 'Chuyển sang đăng nhập' : 'Chuyển sang đăng ký'}
            >
              <Text style={[styles.link, { color: palette.primary }]}>
                {isRegister ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
              </Text>
            </TouchableOpacity>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const createStyles = ({ colors, spacing, radius, typography, layout }) => StyleSheet.create({
  gradient: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  logo: { alignSelf: 'center', marginBottom: spacing.sm },
  title: { fontSize: typography.display, fontWeight: '800', textAlign: 'center' },
  sub: { textAlign: 'center', marginBottom: spacing.xl, marginTop: spacing.xs },
  formCard: { marginTop: spacing.sm },
  input: {
    minHeight: layout.controlHeight, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md,
    borderWidth: layout.borderWidth, borderColor: colors.border, fontSize: typography.body,
  },
  passwordContainer: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: layout.touchTarget + spacing.xs },
  passwordToggle: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: spacing.md,
    width: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldError: {
    color: colors.danger,
    fontSize: typography.caption,
    marginBottom: spacing.sm,
    marginTop: -spacing.xs,
  },
  linkTouch: { minHeight: layout.touchTarget, justifyContent: 'center' },
  link: { textAlign: 'center', marginTop: spacing.sm },
  forgot: { textAlign: 'right', marginBottom: spacing.sm, fontWeight: '600' },
  info: { marginBottom: spacing.md, textAlign: 'center' },
});
