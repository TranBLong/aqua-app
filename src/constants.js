/** Chỉ số cảm biến hiển thị trên ao và lịch sử. */
export const METRICS = [
  { key: 'temp', label: 'Nhiệt độ', unit: '°C', colorKey: 'temperature', iconName: 'thermometer-outline' },
  { key: 'ph', label: 'pH', unit: '', colorKey: 'ph', iconName: 'flask-outline' },
  { key: 'do', label: 'Oxy', unit: 'mg/L', colorKey: 'oxygen', iconName: 'water-outline' },
  { key: 'turbidity', label: 'Độ đục', unit: '%', colorKey: 'turbidity', iconName: 'cloudy-outline' },
];

/** Thiết bị bật/tắt bằng công tắc trên màn chi tiết ao. */
export const DEVICES = [
  { key: 'pump', label: 'Máy bơm', iconName: 'water-outline' },
  { key: 'aerator', label: 'Sục khí', iconName: 'leaf-outline' },
];

export const HISTORY_PRESETS = [
  { key: '24h', label: '24 giờ', ms: 24 * 60 * 60 * 1000 },
  { key: '7d', label: '7 ngày', ms: 7 * 24 * 60 * 60 * 1000 },
  { key: '30d', label: '30 ngày', ms: 30 * 24 * 60 * 60 * 1000 },
];

export const HISTORY_INTERVALS = [
  { key: 'raw', label: 'Raw' },
  { key: 'hour', label: 'Giờ' },
  { key: 'day', label: 'Ngày' },
];

export const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const MAX_SCHEDULES = 20;
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
export const ALL_WEEK_DAYS = [0, 1, 2, 3, 4, 5, 6];

