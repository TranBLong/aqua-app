export function isDeviceOnline(latest, now = Date.now()) {
  if (!latest || latest.online !== true) return false;

  const ts = Number(latest.ts);
  if (!Number.isFinite(ts) || ts <= 0) return false;

  return now - ts <= 30000;
}
