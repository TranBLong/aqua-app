import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import NetInfo from '@react-native-community/netinfo';
import { AuthProvider, useAuth } from '../src/AuthContext';
import ErrorBoundary from '../src/components/ErrorBoundary';
import {
  ThemeModeProvider,
  useAppStyles,
  useAppTheme,
  useThemeMode,
} from '../src/theme';

/** Màn hình chờ thương hiệu khi Firebase khôi phục phiên đăng nhập. */
function Splash() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, spacing, iconSize } = useAppTheme();
  return (
    <LinearGradient colors={[palette.primary, palette.primaryDark]} style={styles.splash}>
      <Ionicons name="fish-outline" size={iconSize.splash} color={palette.onPrimary} />
      <Text style={[styles.title, { color: palette.onPrimary }]}>AquaFarm</Text>
      <Text style={[styles.sub, { color: palette.onPrimary }]}>Trang trại thủy sản thông minh</Text>
      <ActivityIndicator color={palette.onPrimary} style={{ marginTop: spacing.xl }} />
    </LinearGradient>
  );
}

// Chuyển hướng theo trạng thái đăng nhập: chưa đăng nhập -> /login, đã đăng nhập mà đang ở /login -> Home
/** Điều hướng người dùng dựa trên phiên xác thực và route hiện tại. */
function Gate() {
  const { colors: palette } = useAppTheme();
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const notifListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    // Thông báo khi app đang mở
    notifListener.current = Notifications.addNotificationReceivedListener(() => {});

    // User bấm vào thông báo
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data || {};
      if (data.pondId) {
        router.push({
          pathname: '/alerts/[id]',
          params: { id: data.pondId },
        });
      }
    });

    return () => {
      notifListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [router]);

  useEffect(() => {
    if (loading) return;
    const inLogin = segments[0] === 'login';
    if (!user && !inLogin) router.replace('/login');
    else if (user && inLogin) router.replace('/');
  }, [user, loading, segments]);

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.primary },
          headerTintColor: palette.onPrimary,
          headerTitleStyle: { fontWeight: '700' },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Ao nuôi của tôi' }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="add-pond" options={{ title: 'Thêm ao mới', presentation: 'modal' }} />
        <Stack.Screen name="pond/[id]" options={{ title: 'Chi tiết ao' }} />
        <Stack.Screen name="alerts/[id]" options={{ title: 'Cảnh báo' }} />
        <Stack.Screen name="thresholds/[id]" options={{ title: 'Ngưỡng cảnh báo' }} />
        <Stack.Screen name="schedules/[id]" options={{ title: 'Lịch cho ăn' }} />
        <Stack.Screen name="edit-pond/[id]" options={{ title: 'Sửa ao' }} />
        <Stack.Screen name="profile" options={{ title: 'Hồ sơ' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Lịch sử' }} />
      </Stack>
      {/* Splash phủ lên trong lúc Firebase đang khôi phục phiên đăng nhập */}
      {loading && (
        <View style={StyleSheet.absoluteFill}>
          <Splash />
        </View>
      )}
    </>
  );
}

/** Nội dung gốc dùng theme đã được khôi phục trước khi mở các màn hình. */
function RootLayoutContent() {
  const styles = useAppStyles(createStyles);
  const { colors: palette, isDark, iconSize } = useAppTheme();
  const { loaded: themeLoaded } = useThemeMode();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(
        state.isConnected === false ||
        state.isInternetReachable === false
      );
    });

    return unsubscribe;
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        {themeLoaded ? (
          <>
            <StatusBar style={isDark ? 'light' : 'dark'} />

            {isOffline && (
              <View style={[styles.networkBanner, { backgroundColor: palette.warningSurface, borderBottomColor: palette.warning }]}>
                <Ionicons name="cloud-offline-outline" size={iconSize.md} color={palette.warning} />
                <Text style={[styles.networkText, { color: palette.warning }]}>
                  Mất kết nối mạng
                </Text>
              </View>
            )}

            <View style={{ flex: 1 }}>
              <Gate />
            </View>
          </>
        ) : (
          <Splash />
        )}
      </AuthProvider>
    </ErrorBoundary>
  );
}

/** Bố cục gốc: theme, xác thực, thông báo mạng và điều hướng Expo Router. */
export default function RootLayout() {
  return (
    <ThemeModeProvider>
      <RootLayoutContent />
    </ThemeModeProvider>
  );
}

const createStyles = ({ spacing, typography, layout }) => StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  networkBanner: {
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: layout.touchTarget,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderBottomWidth: layout.borderWidth,
    justifyContent: 'center',
  },
  networkText: {
    fontWeight: '700',
    fontSize: typography.caption,
  },
});
