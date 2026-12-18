/** Phân tích payload sensor MQTT và chỉ giữ trường có kiểu dữ liệu hợp lệ. */
export function parseSensorMessage(payload) {
  try {
    const data = JSON.parse(payload);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

    const result = {};
    ['temp', 'hum', 'ph', 'do', 'turbidity', 'uptime'].forEach((key) => {
      if (typeof data[key] === 'number' && Number.isFinite(data[key])) {
        result[key] = data[key];
      }
    });

    ['pump', 'aerator', 'feeder', 'alert'].forEach((key) => {
      if (typeof data[key] === 'boolean') result[key] = data[key];
      else if (data[key] === 0 || data[key] === 1) result[key] = Boolean(data[key]);
    });

    if (data.mode === 'auto' || data.mode === 'manual') result.mode = data.mode;
    return Object.keys(result).length ? result : null;
  } catch (_) {
    return null;
  }
}
