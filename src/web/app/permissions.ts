type Sensor = { requestPermission?: () => Promise<string> };
export function availability(api: Sensor | undefined) {
  return !window.isSecureContext
    ? "HTTPS が必要"
    : !api
      ? "非対応"
      : api.requestPermission
        ? "未許可（開始時に確認）"
        : "許可要求なし";
}
export async function permit(api: Sensor | undefined) {
  if (!window.isSecureContext || !api || !api.requestPermission)
    return availability(api);
  try {
    return (await api.requestPermission()) === "granted" ? "許可" : "拒否";
  } catch {
    return "要求エラー";
  }
}
export function apis() {
  return [
    window.DeviceMotionEvent,
    window.DeviceOrientationEvent,
  ] as unknown as (Sensor | undefined)[];
}
