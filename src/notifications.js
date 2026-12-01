import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { api } from './api';

// Cách hiển thị khi app đang mở
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Xin quyền + lấy Expo Push Token.
 * Trả về token dạng ExponentPushToken[xxx] hoặc null nếu không lấy được.
 */
export async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    console.log('[push] Chỉ thiết bị thật mới nhận remote push');
    return null;
  }

  // Android 13+: tạo channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Cảnh báo ao nuôi',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0b6e99',
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    console.log('[push] Người dùng từ chối quyền thông báo');
    return null;
  }

  // projectId: EAS project (nếu có). Expo Go vẫn có thể lấy token trên một số bản.
  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ||
    Constants?.easConfig?.projectId ||
    undefined;

  try {
    const tokenData = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();
    const token = tokenData?.data;
    if (!token || !token.includes('PushToken[')) {
      console.log('[push] Token không hợp lệ:', token);
      return null;
    }
    console.log('[push] Expo token:', token);
    return token;
  } catch (e) {
    console.warn('[push] Lỗi lấy token:', e.message);
    return null;
  }
}

/** Gửi token lên aqua-api (cần đã đăng nhập). */
export async function savePushTokenToServer(token) {
  if (!token) return;
  try {
    await api('/users/me/push-token', {
      method: 'PUT',
      body: { token },
    });
    console.log('[push] Đã lưu token lên server');
  } catch (e) {
    console.warn('[push] Lưu token thất bại:', e.message);
  }
}

/** Xóa token trên server khi đăng xuất. */
export async function clearPushTokenOnServer() {
  try {
    await api('/users/me/push-token', { method: 'DELETE' });
  } catch (e) {
    // Có thể đã logout / mất mạng — bỏ qua
  }
}

/** Gọi sau khi login thành công: xin quyền + đăng ký token. */
export async function setupPushAfterLogin() {
  const token = await registerForPushNotificationsAsync();
  if (token) await savePushTokenToServer(token);
  return token;
}