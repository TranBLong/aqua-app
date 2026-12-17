import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useAuth, authErrorMessage } from '../src/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../src/theme';
import { Card, PrimaryButton, ErrorBanner } from '../src/ui';

export default function LoginScreen() {
  const { login, register, resetPassword } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <LinearGradient colors={[colors.primary, '#064a6b']} style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>🐟</Text>
          <Text style={styles.title}>AquaFarm</Text>
          <Text style={styles.sub}>{isRegister ? 'Tạo tài khoản mới' : 'Đăng nhập để tiếp tục'}</Text>

          <Card style={styles.formCard}>
            {isRegister && (
              <TextInput style={styles.input} placeholder="Tên hiển thị" value={name} onChangeText={setName} />
            )}
            <TextInput
              style={styles.input}
              placeholder="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            {!!validateForm().email && (
              <Text style={styles.fieldError}>{validateForm().email}</Text>
            )}
            <TextInput
              style={styles.input}
              placeholder="Mật khẩu"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={submit}
            />
            {!!validateForm().password && (
              <Text style={styles.fieldError}>{validateForm().password}</Text>
            )}

            {!isRegister && (
              <TouchableOpacity onPress={forgot} disabled={busy}>
                <Text style={styles.forgot}>Quên mật khẩu?</Text>
              </TouchableOpacity>
            )}

            <ErrorBanner message={error} />
            {!!info && <Text style={styles.info}>{info}</Text>}

            <PrimaryButton
              title={isRegister ? 'Đăng ký' : 'Đăng nhập'}
              busy={busy}
              disabled={Object.keys(validateForm()).length > 0}
              onPress={submit}
            />

            <TouchableOpacity onPress={() => { setIsRegister(!isRegister); setError(''); setInfo(''); }}>
              <Text style={styles.link}>
                {isRegister ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
              </Text>
            </TouchableOpacity>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { fontSize: 56, textAlign: 'center' },
  title: { fontSize: 32, fontWeight: '800', textAlign: 'center', color: '#fff' },
  sub: { textAlign: 'center', color: '#dcecf4', marginBottom: 24, marginTop: 4 },
  formCard: { marginTop: 8 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: '#d5e3ea', fontSize: 16,
  },
  error: { color: '#c0392b', marginBottom: 12, textAlign: 'center' },
  fieldError: {
    color: '#ffcccc',
    fontSize: 12,
    marginBottom: 10,
    marginTop: -6,
  },
  btn: { backgroundColor: '#0b6e99', borderRadius: 10, padding: 15, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { color: '#0b6e99', textAlign: 'center', marginTop: 18 },
  forgot: { color: '#0b6e99', textAlign: 'right', marginBottom: 8, fontWeight: '600' },
  info: { color: '#1e7a46', marginBottom: 12, textAlign: 'center' },
});
