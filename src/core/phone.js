/**
 * Телефон это сенсорный экран, узкий (вертикально) или низкий (горизонтально).
 * Одной ширины мало: повёрнутый боком телефон шире 700 px. Планшеты и компьютер сюда не попадают.
 */
export const PHONE_QUERY = '(pointer: coarse) and (max-width: 700px), (pointer: coarse) and (max-height: 540px)';

export function isPhone(win = globalThis.window) {
  try {
    const forced = new URLSearchParams(win?.location?.search ?? '').get('col_phone'); // отладка: ?col_phone=1 или 0
    if (forced === '1') return true;
    if (forced === '0') return false;
    return Boolean(win?.matchMedia?.(PHONE_QUERY).matches);
  } catch (error) {
    console.error('[Колизей] определение телефона:', error);
    return false;
  }
}
