import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_STORAGE_KEY = '@aquafarm/theme_mode';
const THEME_MODES = ['light', 'dark', 'system'];
const ThemeModeContext = createContext({
  mode: 'system',
  loaded: false,
  setMode: async () => {},
});

/** Thang khoảng cách dùng chung: 4, 8, 12, 16 và 24 dp. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

/** Bán kính bo góc chuẩn cho thẻ, nút và huy hiệu. */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

/** Kiểu chữ dùng chung trong giao diện. */
export const typography = {
  caption: 12,
  captionLineHeight: 18,
  body: 16,
  bodyLineHeight: 20,
  subtitle: 18,
  title: 22,
  display: 32,
};

/** Cỡ icon theo cấp độ và chức năng. */
export const iconSize = {
  xs: 14,
  sm: 16,
  md: 18,
  lg: 20,
  xl: 24,
  xxl: 28,
  feature: 36,
  hero: 44,
  brand: 56,
  splash: 64,
};

/** Kích thước ảnh/biểu đồ có vai trò cụ thể trong bố cục. */
export const layout = {
  touchTarget: 44,
  controlHeight: 48,
  rowHeight: 52,
  alertHeight: 40,
  badgeHeight: 28,
  markerSize: 8,
  metricTileHeight: 128,
  borderWidth: 1,
  emptyActionWidth: 160,
  pondPhotoHeight: 180,
  pondCardImageHeight: 128,
  compactChartHeight: 180,
  historyChartHeight: 200,
};

const palettes = {
  light: {
    primary: '#0b6e99',
    primaryDark: '#0b3d5c',
    success: '#16794a',
    warning: '#9a5200',
    danger: '#b42318',
    surface: '#ffffff',
    surfaceAlt: '#e8f1f6',
    background: '#f2f8fb',
    text: '#22313a',
    muted: '#52636d',
    border: '#cde0ea',
    onPrimary: '#ffffff',
    successSurface: '#e4f5ea',
    warningSurface: '#fff3cd',
    dangerSurface: '#fdecea',
    disabled: '#aabac3',
    overlay: 'rgba(0, 0, 0, 0.45)',
    temperature: '#b54708',
    ph: '#6941c6',
    oxygen: '#0b6e99',
    turbidity: '#52636d',
    white: '#ffffff',
  },
  dark: {
    primary: '#66c5e3',
    primaryDark: '#a6e2f2',
    success: '#69d39a',
    warning: '#ffca76',
    danger: '#ff827a',
    surface: '#142933',
    surfaceAlt: '#1d3742',
    background: '#091a22',
    text: '#edf6f8',
    muted: '#b4c6ce',
    border: '#3a5661',
    onPrimary: '#08202a',
    successSurface: '#173c31',
    warningSurface: '#49351e',
    dangerSurface: '#482a2b',
    disabled: '#526771',
    overlay: 'rgba(0, 0, 0, 0.72)',
    temperature: '#ffb36b',
    ph: '#c4a7ff',
    oxygen: '#66c5e3',
    turbidity: '#bdcbd0',
    white: '#ffffff',
  },
};

/** Bảng màu sáng mặc định cho cấu hình tĩnh và thư viện biểu đồ. */
export const colors = palettes.light;

const baseShadow = {
  shadowOpacity: 0.08,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

/** Cung cấp lựa chọn giao diện và khôi phục lựa chọn đã lưu. */
export function ThemeModeProvider({ children }) {
  const [mode, setMode] = useState('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((savedMode) => {
        if (mounted && THEME_MODES.includes(savedMode)) {
          setMode(savedMode);
        }
      })
      .catch((error) => {
        console.warn('[theme] Không đọc được giao diện đã lưu:', error.message);
      })
      .finally(() => {
        if (mounted) setLoaded(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const updateMode = async (nextMode) => {
    if (!THEME_MODES.includes(nextMode)) {
      console.warn('[theme] Chế độ giao diện không hợp lệ:', nextMode);
      return;
    }

    setMode(nextMode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch (error) {
      console.warn('[theme] Không thể lưu giao diện:', error.message);
    }
  };

  return (
    <ThemeModeContext.Provider value={{ mode, loaded, setMode: updateMode }}>
      {children}
    </ThemeModeContext.Provider>
  );
}

/** Đọc chế độ giao diện hiện tại và hàm đổi chế độ. */
export function useThemeMode() {
  return useContext(ThemeModeContext);
}

/** Lấy bộ token theo chế độ được chọn hoặc theo giao diện hệ thống. */
export function useAppTheme() {
  const systemScheme = useColorScheme();
  const { mode } = useThemeMode();
  const dark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  return {
    colors: dark ? palettes.dark : palettes.light,
    spacing,
    radius,
    layout,
    iconSize,
    typography,
    shadow: { ...baseShadow, shadowColor: dark ? '#000000' : '#173744' },
    isDark: dark,
  };
}

/** Tạo StyleSheet phụ thuộc bảng màu hiện tại để hỗ trợ đổi giao diện động. */
export function useAppStyles(factory) {
  const theme = useAppTheme();
  return useMemo(() => factory(theme), [factory, theme.colors]);
}
