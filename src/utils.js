export function isDeviceOnline(latest, now = Date.now()) {
  if (!latest || latest.online !== true) return false;

  const ts = Number(latest.ts);
  if (!Number.isFinite(ts) || ts <= 0) return false;

  return now - ts <= 30000;
}

/** Thêm số 0 phía trước nếu nhỏ hơn 10. */
export function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

/** Nhãn trục X của biểu đồ lịch sử. rangeKey: 24h | 7d | 30d. */
export function formatTs(ts, rangeKey) {
  const d = new Date(ts);
  if (rangeKey === '24h') return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
}

/** Thời gian đầy đủ dd/mm HH:mm. */
export function formatFull(ts) {
  const d = new Date(ts);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Thời điểm cho ăn trên nhật ký lịch. */
export function formatFeedTime(ts) {
  if (!ts) return '--';
  return formatFull(ts);
}

/** Chỉ giữ chữ số và chèn dấu : khi nhập giờ. */
export function formatTimeInput(text) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/** Làm tròn số liệu theo loại cảm biến. */
export function formatMetricValue(value, key) {
  if (typeof value !== 'number') return '--';
  if (key === 'ph' || key === 'do') return value.toFixed(2);
  if (key === 'turbidity') return value.toFixed(0);
  return value.toFixed(1);
}

/**
 * So sánh giá trị với ngưỡng.
 * Trả về 'low' | 'high' | 'normal' | null.
 */
export function metricState(key, val, thresholds) {
  if (typeof val !== 'number' || !thresholds) return null;
  const min = thresholds[`${key}Min`];
  const max = thresholds[`${key}Max`];
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  if (val < min) return 'low';
  if (val > max) return 'high';
  const margin = (max - min) * 0.1;
  if (val - min <= margin || max - val <= margin) return 'near';
  return 'normal';
}

/** Interval mặc định theo khoảng thời gian lịch sử. */
export function defaultHistoryInterval(rangeKey) {
  if (rangeKey === '24h') return 'raw';
  if (rangeKey === '7d') return 'hour';
  return 'day';
}
