import NetInfo from '@react-native-community/netinfo';
import { auth } from './firebase';
import { API_URL } from './config';

let wasOffline = false;

export function subscribeNetworkRecovery(callback) {
  return NetInfo.addEventListener((state) => {
    const online =
      state.isConnected !== false &&
      state.isInternetReachable !== false;

    if (!online) {
      wasOffline = true;
    } else if (wasOffline) {
      wasOffline = false;
      callback?.();
    }
  });
}

const isNetworkError = (error) =>
  error?.name === 'AbortError' ||
  /network request failed|fetch failed|không kết nối được api|api phản hồi quá lâu/i
    .test(error?.message || '');

export async function api(
  path,
  { method = 'GET', body, isFormData = false } = {}
) {
  const user = auth.currentUser;
  if (!user) throw new Error('Bạn chưa đăng nhập');

  const token = await user.getIdToken();

  let res;
  let lastError;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      res = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body && !isFormData
            ? { 'Content-Type': 'application/json' }
            : {}),
        },
        body: body
          ? isFormData
            ? body
            : JSON.stringify(body)
          : undefined,
        signal: controller.signal,
      });

      break;
    } catch (e) {
      lastError = new Error(
        e.name === 'AbortError'
          ? 'API phản hồi quá lâu. Kiểm tra server đang chạy chưa.'
          : 'Không kết nối được API. Kiểm tra API_URL và WiFi.'
      );

      if (attempt === 0 && isNetworkError(lastError)) {
        continue;
      }

      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  if (!res) throw lastError || new Error('Không kết nối được API');

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch (_) {}

  if (!res.ok) {
    throw new Error((data && data.error) || `Lỗi ${res.status}`);
  }

  return data;
}
